import { ConversationTurn, Correction, TutorResponse } from '../types/tutor.types';
import { TUTOR_SYSTEM_PROMPT } from '../prompts/tutor.prompt';

type LlmProvider = {
  name: 'Groq' | 'OpenRouter';
  endpoint: string;
  apiKey: string;
  model: string;
  headers?: Record<string, string>;
};

const TUTOR_RESPONSE_SCHEMA = {
  type: 'json_schema',
  json_schema: {
    name: 'tutor_response',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reply: { type: 'string' },
        should_continue: { type: 'boolean' },
        corrections: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              original: { type: 'string' },
              corrected: { type: 'string' },
              type: {
                type: 'string',
              },
              explanation: { type: 'string' },
            },
            required: ['original', 'corrected', 'type', 'explanation'],
          },
        },
      },
      required: ['reply', 'should_continue', 'corrections'],
    },
  },
} as const;

const CORRECTION_TYPE_ALIASES: Record<string, Correction['type']> = {
  grammar: 'grammar',
  punctuation: 'grammar',
  capitalization: 'grammar',
  syntax: 'grammar',
  spelling: 'grammar',
  vocabulary: 'vocabulary',
  word_choice: 'vocabulary',
  wordchoice: 'vocabulary',
  naturalness: 'naturalness',
  phrasing: 'naturalness',
  fluency: 'fluency',
  pronunciation: 'fluency',
};

export class OpenRouterService {
  private isConfigured(apiKey: string, placeholder: string): boolean {
    return Boolean(apiKey && apiKey !== placeholder);
  }

  private getProviders(): LlmProvider[] {
    const groqApiKey = process.env.GROQ_API_KEY || process.env.GROQ_API || '';
    const openRouterApiKey = process.env.OPENROUTER_API_KEY || '';
    const providers: LlmProvider[] = [];

    if (this.isConfigured(groqApiKey, 'your_groq_api_key_here')) {
      providers.push({
        name: 'Groq',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: groqApiKey,
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      });
    }

    if (this.isConfigured(openRouterApiKey, 'your_openrouter_api_key_here')) {
      providers.push({
        name: 'OpenRouter',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterApiKey,
        model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku',
        headers: {
          'HTTP-Referer': 'https://ai-english-tutor.local',
          'X-Title': 'AI English Tutor Video Call',
        },
      });
    }

    return providers;
  }

  async generateTutorResponse(history: ConversationTurn[]): Promise<TutorResponse> {
    const providers = this.getProviders();
    if (providers.length === 0) {
      console.warn('[LLM] No configured provider found. Set GROQ_API (or GROQ_API_KEY) or OPENROUTER_API_KEY.');
      throw new Error('No LLM API key is configured. Please set GROQ_API (or GROQ_API_KEY) or OPENROUTER_API_KEY.');
    }

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: TUTOR_SYSTEM_PROMPT },
    ];

    for (const turn of history) {
      messages.push({
        role: turn.speaker === 'tutor' ? 'assistant' : 'user',
        content: turn.text,
      });
    }

    let lastFailure = 'No provider request was made.';
    for (const provider of providers) {
      console.log(`[VOICE-9] Sending transcript to ${provider.name} (model: ${provider.model}, turnCount: ${history.length})`);

      try {
        const response = await fetch(provider.endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json',
            ...provider.headers,
          },
          body: JSON.stringify({
            model: provider.model,
            messages,
            // Groq GPT-OSS supports strict structured outputs. JSON-object mode
            // alone allows it to return regular prose, which Groq then rejects.
            response_format: provider.name === 'Groq' ? TUTOR_RESPONSE_SCHEMA : { type: 'json_object' },
            temperature: 0.7,
            // GPT-OSS uses part of the completion budget for reasoning before it
            // emits the JSON object. A 400-token cap can therefore end the
            // response before a valid document is produced.
            max_tokens: provider.name === 'Groq' ? 1000 : 400,
            ...(provider.name === 'Groq' ? { reasoning_effort: 'low' } : {}),
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          const recoveredResponse = this.recoverGroqSchemaFailure(provider.name, errorText);
          if (recoveredResponse) {
            console.warn(`[${provider.name}] Recovered a valid response from a structured-output validation error.`);
            return recoveredResponse;
          }
          lastFailure = `${provider.name} returned ${response.status}: ${errorText}`;
          console.warn(`[${provider.name}] Request failed; trying the next configured provider.`, lastFailure);
          continue;
        }

        const data = await response.json();
        const rawContent = data.choices?.[0]?.message?.content || '';
        console.log(`[VOICE-10] ${provider.name} response received`);
        return this.parseTutorResponse(rawContent, provider.name);
      } catch (error) {
        lastFailure = `${provider.name} request failed: ${error instanceof Error ? error.message : String(error)}`;
        console.warn(`[${provider.name}] Request error; trying the next configured provider.`, lastFailure);
      }
    }

    console.error('[LLM] All configured providers failed.', lastFailure);
    throw new Error('The AI tutor is currently unavailable. Please try speaking again in a few seconds.');
  }

  private parseTutorResponse(rawContent: string, providerName: string): TutorResponse {
    const parsed = this.tryParseTutorResponse(rawContent);
    if (parsed) return parsed;

    console.warn(`[${providerName}] Failed to parse model JSON, falling back cleanly:`, rawContent);
    return {
      reply: rawContent || "I understand! That sounds great. What else did you do today?",
      should_continue: true,
      corrections: [],
    };
  }

  private recoverGroqSchemaFailure(providerName: LlmProvider['name'], errorText: string): TutorResponse | null {
    if (providerName !== 'Groq') return null;

    try {
      const errorResponse = JSON.parse(errorText) as {
        error?: { code?: string; failed_generation?: string };
      };
      if (errorResponse.error?.code !== 'json_validate_failed' || !errorResponse.error.failed_generation) {
        return null;
      }

      return this.tryParseTutorResponse(errorResponse.error.failed_generation);
    } catch {
      return null;
    }
  }

  private tryParseTutorResponse(rawContent: string): TutorResponse | null {
    const jsonString = rawContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    try {
      const parsed = JSON.parse(jsonString) as Record<string, unknown>;
      if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) return null;

      return {
        reply: parsed.reply.trim(),
        should_continue: typeof parsed.should_continue === 'boolean' ? parsed.should_continue : true,
        corrections: Array.isArray(parsed.corrections)
          ? parsed.corrections
              .map((correction) => this.normalizeCorrection(correction))
              .filter((correction): correction is Correction => correction !== null)
          : [],
      };
    } catch {
      return null;
    }
  }

  private normalizeCorrection(value: unknown): Correction | null {
    if (!value || typeof value !== 'object') return null;

    const correction = value as Record<string, unknown>;
    const original = typeof correction.original === 'string' ? correction.original.trim() : '';
    const corrected = typeof correction.corrected === 'string' ? correction.corrected.trim() : '';
    const explanation = typeof correction.explanation === 'string' ? correction.explanation.trim() : '';
    if (!original || !corrected || !explanation) return null;

    const rawType = typeof correction.type === 'string' ? correction.type.toLowerCase().replace(/[\s-]+/g, '_') : '';
    return {
      original,
      corrected,
      type: CORRECTION_TYPE_ALIASES[rawType] || 'grammar',
      explanation,
    };
  }
}
