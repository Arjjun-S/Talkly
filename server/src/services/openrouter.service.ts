import { ConversationTurn, TutorResponse } from '../types/tutor.types';
import { TUTOR_SYSTEM_PROMPT } from '../prompts/tutor.prompt';

export class OpenRouterService {
  private getApiKey(): string {
    return process.env.OPENROUTER_API_KEY || '';
  }

  private getModel(): string {
    return process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku';
  }

  async generateTutorResponse(history: ConversationTurn[]): Promise<TutorResponse> {
    const apiKey = this.getApiKey();
    if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
      console.warn('[OpenRouter] OPENROUTER_API_KEY is missing in backend environment.');
      throw new Error('OpenRouter API key is missing. Please set OPENROUTER_API_KEY in server environment.');
    }

    const model = this.getModel();
    console.log(`[VOICE-9] Sending transcript to OpenRouter (model: ${model}, turnCount: ${history.length})`);

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: TUTOR_SYSTEM_PROMPT },
    ];

    for (const turn of history) {
      messages.push({
        role: turn.speaker === 'tutor' ? 'assistant' : 'user',
        content: turn.text,
      });
    }

    // Helper for making single completion attempt
    const makeRequest = async () => {
      return await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://ai-english-tutor.local',
          'X-Title': 'AI English Tutor Video Call',
        },
        body: JSON.stringify({
          model,
          messages,
          response_format: { type: 'json_object' },
          temperature: 0.7,
          max_tokens: 400,
        }),
      });
    };

    let response = await makeRequest();

    // Single Retry logic for 429 Upstream Rate Limits
    if (response.status === 429) {
      console.warn('[OpenRouter] 429 Rate Limit encountered upstream. Reading retry delay...');
      const errorText = await response.text();
      let retryAfterSec = 5;

      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.retry_after_seconds) {
          retryAfterSec = Math.min(Number(errorJson.retry_after_seconds), 15);
        }
      } catch {
        const headerRetry = response.headers.get('Retry-After');
        if (headerRetry) {
          retryAfterSec = Math.min(Number(headerRetry), 15);
        }
      }

      console.warn(`[OpenRouter] Waiting ${retryAfterSec} seconds before single retry attempt...`);
      await new Promise((res) => setTimeout(res, retryAfterSec * 1000));

      console.log('[OpenRouter] Retrying OpenRouter request (attempt 2 of 2)...');
      response = await makeRequest();
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[OpenRouter API Error ${response.status}]:`, errorText);

      if (response.status === 429) {
        throw new Error('The AI tutor is currently busy due to high provider demand. Please try speaking again in a few seconds.');
      }
      throw new Error(`OpenRouter request failed with status ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('[VOICE-10] OpenRouter response received');

    const rawContent = data.choices?.[0]?.message?.content || '';
    const jsonString = rawContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    try {
      const parsed: TutorResponse = JSON.parse(jsonString);
      return {
        reply: parsed.reply || "That's very interesting! Can you tell me more about that?",
        should_continue: parsed.should_continue ?? true,
        corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
      };
    } catch (parseErr) {
      console.warn('[OpenRouter Service] Failed to parse model JSON, falling back cleanly:', rawContent);
      return {
        reply: rawContent || "I understand! That sounds great. What else did you do today?",
        should_continue: true,
        corrections: [],
      };
    }
  }
}
