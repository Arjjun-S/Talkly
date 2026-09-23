import { dbService, FullSessionData } from '../db/database';
import { ASSESSMENT_SYSTEM_PROMPT } from '../prompts/assessment.prompt';
import { ClassificationService, ClassificationResult } from './classification.service';

export interface AssessmentFeedbackItem {
  original_text: string;
  corrected_text: string;
  explanation: string;
  feedback_type: string;
  start_position?: number | null;
  end_position?: number | null;
}

export interface AssessmentLlmOutput {
  response: string;
  feedback: AssessmentFeedbackItem[];
  next_question: string;
  conversation_complete: boolean;
}

export interface ProcessTurnResult {
  response: string;
  spoken_text: string;
  next_question: string;
  question_number: number;
  conversation_complete: boolean;
  feedback: AssessmentFeedbackItem[];
  classification?: ClassificationResult | null;
}

export class AssessmentService {
  private classificationService = new ClassificationService();
  public static readonly STATIC_QUESTION_1 = "Hello! I'm your English tutor Alex today. How was your day?";

  // Start new assessment session
  async startSession(userId?: string): Promise<{ sessionId: string; questionNumber: number; initialQuestion: string }> {
    const session = dbService.createSession(userId);

    // Save initial static AI question turn
    dbService.saveMessage({
      sessionId: session.id,
      questionNumber: 1,
      speaker: 'ai',
      message: AssessmentService.STATIC_QUESTION_1,
      aiResponse: JSON.stringify({
        response: AssessmentService.STATIC_QUESTION_1,
        feedback: [],
        next_question: '',
        conversation_complete: false,
      }),
    });

    return {
      sessionId: session.id,
      questionNumber: 1,
      initialQuestion: AssessmentService.STATIC_QUESTION_1,
    };
  }

  // Process user speech turn
  async processTurn(params: {
    sessionId: string;
    questionNumber: number;
    rawTranscript: string;
    currentQuestion: string;
  }): Promise<ProcessTurnResult> {
    const { sessionId, questionNumber, rawTranscript, currentQuestion } = params;

    if (!rawTranscript || !rawTranscript.trim()) {
      throw new Error('Empty transcript received. Please try speaking again.');
    }

    const session = dbService.getSession(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    // 1. Save user raw speech message
    const userMessage = dbService.saveMessage({
      sessionId,
      questionNumber,
      speaker: 'user',
      message: rawTranscript.trim(),
      rawTranscript: rawTranscript.trim(),
    });

    // 2. Fetch conversation history for LLM context
    const fullSession = dbService.getFullSession(sessionId);
    const messages = fullSession?.messages || [];

    // 3. Call LLM for structured reaction, feedback, and next question
    const isLastQuestion = questionNumber >= 10;
    const llmResult = await this.callAssessmentLlm({
      questionNumber,
      currentQuestion,
      rawTranscript: rawTranscript.trim(),
      history: messages,
      isLastQuestion,
    });

    // 4. Calculate character spans for feedback underline
    const normalizedFeedbacks: AssessmentFeedbackItem[] = (llmResult.feedback || []).map((fb) => {
      let start_position: number | null = null;
      let end_position: number | null = null;

      if (fb.original_text) {
        const lowerRaw = rawTranscript.toLowerCase();
        const lowerTarget = fb.original_text.toLowerCase().trim();
        const index = lowerRaw.indexOf(lowerTarget);
        if (index !== -1) {
          start_position = index;
          end_position = index + lowerTarget.length;
        }
      }

      // Persist feedback row in DB
      dbService.saveFeedback({
        messageId: userMessage.id,
        originalText: fb.original_text || '',
        correctedText: fb.corrected_text || '',
        explanation: fb.explanation || '',
        feedbackType: fb.feedback_type || 'grammar',
        startPosition: start_position ?? undefined,
        endPosition: end_position ?? undefined,
      });

      return {
        ...fb,
        start_position,
        end_position,
      };
    });

    // Determine what Alex speaks via TTS
    // For Q1-Q9: Alex speaks response + asks next question naturally
    // For Q10: Alex speaks response + concludes session
    let spokenText = '';
    if (isLastQuestion) {
      spokenText = llmResult.response;
    } else if (llmResult.next_question) {
      spokenText = `${llmResult.response} ${llmResult.next_question}`.trim();
    } else {
      spokenText = llmResult.response;
    }

    // 5. Save AI response message in DB
    dbService.saveMessage({
      sessionId,
      questionNumber,
      speaker: 'ai',
      message: spokenText,
      aiResponse: JSON.stringify(llmResult),
    });

    // 6. Handle completion & CEFR classification after Question 10
    let classificationResult: ClassificationResult | null = null;
    const conversationComplete = isLastQuestion || llmResult.conversation_complete;

    if (conversationComplete) {
      console.log(`[Assessment] Question ${questionNumber} completed. Proceeding to CEFR classification...`);

      // Collect all 10 user responses from DB
      const latestFull = dbService.getFullSession(sessionId);
      const userResponses = (latestFull?.messages || [])
        .filter((m) => m.speaker === 'user')
        .map((m) => {
          // Find matching AI question for this turn
          const aiMsg = latestFull?.messages.find(
            (aim) => aim.speaker === 'ai' && aim.question_number === m.question_number
          );
          return {
            question_number: m.question_number,
            question: aiMsg ? aiMsg.message : `Question ${m.question_number}`,
            response: m.raw_transcript || m.message,
          };
        });

      // Call ML classification interface
      classificationResult = await this.classificationService.classifyAssessment({
        assessment_id: sessionId,
        responses: userResponses,
      });

      // Persist classification & mark session complete
      dbService.saveClassification({
        sessionId,
        predictedCefr: classificationResult.cefr_level,
        modelName: classificationResult.model_name,
        modelVersion: classificationResult.model_version,
      });

      dbService.completeSession(sessionId, classificationResult.cefr_level);
      console.log(`[Assessment] Session ${sessionId} marked complete with CEFR: ${classificationResult.cefr_level}`);
    }

    return {
      response: llmResult.response,
      spoken_text: spokenText,
      next_question: isLastQuestion ? '' : llmResult.next_question,
      question_number: isLastQuestion ? 10 : questionNumber + 1,
      conversation_complete: conversationComplete,
      feedback: normalizedFeedbacks,
      classification: classificationResult,
    };
  }

  // Retrieve full session with turns and feedback for page reloads / review
  getSession(sessionId: string): FullSessionData | null {
    return dbService.getFullSession(sessionId);
  }

  // Call LLM using OpenRouter (respecting OPENROUTER_MODEL from .env) or Groq fallback
  private async callAssessmentLlm(params: {
    questionNumber: number;
    currentQuestion: string;
    rawTranscript: string;
    history: any[];
    isLastQuestion: boolean;
  }): Promise<AssessmentLlmOutput> {
    const { questionNumber, currentQuestion, rawTranscript, history, isLastQuestion } = params;

    const openRouterApiKey = process.env.OPENROUTER_API_KEY || '';
    const openRouterModel = process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku';
    const groqApiKey = process.env.GROQ_API_KEY || process.env.GROQ_API || '';
    const groqModel = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

    const providers: Array<{ name: string; endpoint: string; apiKey: string; model: string; headers?: Record<string, string> }> = [];

    // Prioritize OpenRouter if key exists (as specified in rule 10 & 34)
    if (openRouterApiKey && openRouterApiKey !== 'your_openrouter_api_key_here') {
      providers.push({
        name: 'OpenRouter',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openRouterApiKey,
        model: openRouterModel,
        headers: {
          'HTTP-Referer': 'https://talkly.ai',
          'X-Title': 'Talkly English Assessment',
        },
      });
    }

    // Fallback to Groq if configured
    if (groqApiKey && groqApiKey !== 'your_groq_api_key_here') {
      providers.push({
        name: 'Groq',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: groqApiKey,
        model: groqModel,
      });
    }

    if (providers.length === 0) {
      console.warn('[LLM] No configured provider found. Generating intelligent fallback response.');
      return this.generateFallbackLlmOutput(questionNumber, rawTranscript, isLastQuestion);
    }

    // Format prompt messages
    const formattedMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: ASSESSMENT_SYSTEM_PROMPT },
    ];

    // Include recent turns for context
    const recentTurns = history.slice(-6);
    for (const turn of recentTurns) {
      formattedMessages.push({
        role: turn.speaker === 'user' ? 'user' : 'assistant',
        content: turn.message,
      });
    }

    // Add current user turn with explicit question number context
    formattedMessages.push({
      role: 'user',
      content: `[Current Question ${questionNumber}/10]: "${currentQuestion}"\n[Learner Spoken Answer]: "${rawTranscript}"\nProvide your structured JSON response.`,
    });

    let lastError: any = null;

    for (const provider of providers) {
      try {
        console.log(`[Assessment LLM] Calling ${provider.name} (model: ${provider.model}) for turn ${questionNumber}/10`);
        const response = await fetch(provider.endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${provider.apiKey}`,
            'Content-Type': 'application/json',
            ...(provider.headers || {}),
          },
          body: JSON.stringify({
            model: provider.model,
            messages: formattedMessages,
            response_format: { type: 'json_object' },
            temperature: 0.7,
            max_tokens: 600,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          console.warn(`[${provider.name}] HTTP ${response.status}: ${errText}`);
          lastError = new Error(`${provider.name} error: ${errText}`);
          continue;
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        const parsed = this.parseLlmJson(content);
        if (parsed) {
          return parsed;
        }
      } catch (err) {
        console.warn(`[Assessment LLM] ${provider.name} call failed:`, err);
        lastError = err;
      }
    }

    console.warn('[Assessment LLM] All providers failed, using robust fallback output.', lastError);
    return this.generateFallbackLlmOutput(questionNumber, rawTranscript, isLastQuestion);
  }

  private parseLlmJson(rawText: string): AssessmentLlmOutput | null {
    try {
      const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);

      if (typeof parsed.response !== 'string' || !parsed.response.trim()) {
        return null;
      }

      const feedback = Array.isArray(parsed.feedback)
        ? parsed.feedback
            .filter((item: any) => item && typeof item.original_text === 'string' && typeof item.corrected_text === 'string')
            .map((item: any) => ({
              original_text: String(item.original_text).trim(),
              corrected_text: String(item.corrected_text).trim(),
              explanation: String(item.explanation || 'Suggested natural phrasing.').trim(),
              feedback_type: String(item.feedback_type || 'grammar').toLowerCase().trim(),
            }))
        : [];

      return {
        response: parsed.response.trim(),
        feedback,
        next_question: typeof parsed.next_question === 'string' ? parsed.next_question.trim() : '',
        conversation_complete: Boolean(parsed.conversation_complete),
      };
    } catch {
      return null;
    }
  }

  private generateFallbackLlmOutput(questionNumber: number, rawTranscript: string, isLastQuestion: boolean): AssessmentLlmOutput {
    if (isLastQuestion) {
      return {
        response: "That's a great question! I love helping students learn English every day. It's been wonderful chatting with you, but that's all for our session today. Great job!",
        feedback: [],
        next_question: '',
        conversation_complete: true,
      };
    }

    const defaultNextQuestions = [
      "Can you tell me a little about yourself and what you like to do?",
      "What do you usually do in your free time or on weekends?",
      "Tell me about something fun or memorable you did recently.",
      "What are you planning to do over the next few days?",
      "What is something you really enjoy, and why do you like it so much?",
      "If you could travel anywhere in the world, where would you go?",
      "Tell me about a problem or challenge you faced recently and how you solved it.",
      "Do you think technology makes people's lives better? Why or why not?",
      "Before we finish, is there anything you would like to ask me?",
    ];

    const nextQ = defaultNextQuestions[questionNumber - 1] || "What else would you like to share?";

    // Detect basic past tense error example if user said "go yesterday"
    const feedback: AssessmentFeedbackItem[] = [];
    if (/\bgo\b/i.test(rawTranscript) && /\byesterday\b/i.test(rawTranscript)) {
      feedback.push({
        original_text: 'go',
        corrected_text: 'went',
        explanation: "Use the past tense 'went' because 'yesterday' refers to a completed past event.",
        feedback_type: 'tense',
      });
    }

    return {
      response: "That's really interesting! Thank you for sharing that with me.",
      feedback,
      next_question: nextQ,
      conversation_complete: false,
    };
  }
}

export const assessmentService = new AssessmentService();
