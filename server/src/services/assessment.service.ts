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
  next_question: string | null;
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

export const CANONICAL_QUESTIONS: Record<number, string> = {
  1: "How was your day?",
  2: "Tell me about yourself.",
  3: "What do you do for fun?",
  4: "What did you do yesterday?",
  5: "What are your plans tomorrow?",
  6: "What do you enjoy most?",
  7: "Where would you like to travel?",
  8: "Tell me about a problem you solved.",
  9: "Does technology make life better?",
  10: "Do you have a question for me?",
};

export class AssessmentService {
  private classificationService = new ClassificationService();
  public static readonly STATIC_QUESTION_1 = "How was your day?";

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

    // Determine short response and next question
    // Ensure response is short (1 sentence or 2 very short sentences)
    let shortResponse = (llmResult.response || 'Nice!').trim();
    if (shortResponse.length > 80) {
      const sentenceMatch = shortResponse.match(/^([^.!?]+[.!?])/);
      if (sentenceMatch) {
        shortResponse = sentenceMatch[1].trim();
      }
    }

    let nextQuestion = '';
    if (!isLastQuestion) {
      const nextQNum = questionNumber + 1;
      const rawNext = (llmResult.next_question || '').trim();
      // Ensure question is short and not explanatory
      if (
        rawNext &&
        rawNext.length < 80 &&
        !rawNext.toLowerCase().includes('test') &&
        !rawNext.toLowerCase().includes('understand') &&
        !rawNext.toLowerCase().includes('assess')
      ) {
        nextQuestion = rawNext;
      } else {
        nextQuestion = CANONICAL_QUESTIONS[nextQNum] || "What else would you like to share?";
      }
    }

    // Determine what Alex speaks via TTS
    // For Q1-Q9: Alex speaks short response + short next question
    // For Q10: Alex speaks short concluding response
    let spokenText = '';
    if (isLastQuestion) {
      spokenText = shortResponse || "Good question! I have to go now. See you!";
    } else {
      spokenText = `${shortResponse} ${nextQuestion}`.trim();
    }

    // 5. Save AI response message in DB
    dbService.saveMessage({
      sessionId,
      questionNumber,
      speaker: 'ai',
      message: spokenText,
      aiResponse: JSON.stringify(llmResult),
    });

    // 6. Strict Safeguard: conversation_complete ONLY on Question 10!
    // Never allow early termination at Q6 or earlier!
    const conversationComplete = isLastQuestion;
    let classificationResult: ClassificationResult | null = null;

    if (conversationComplete) {
      console.log(`[Assessment] Question 10 completed. Validating all 10 responses exist before CEFR classification...`);

      const latestFull = dbService.getFullSession(sessionId);
      const userMessages = (latestFull?.messages || []).filter((m) => m.speaker === 'user');
      const answeredNumbers = new Set(userMessages.map((m) => m.question_number));
      const all10Exist = Array.from({ length: 10 }, (_, i) => i + 1).every((num) => answeredNumbers.has(num));

      if (userMessages.length < 10 || !all10Exist) {
        console.error(`[Assessment] State safeguard blocked classification: Answered ${userMessages.length}/10 questions (numbers: ${Array.from(answeredNumbers).join(',')}).`);
        throw new Error(`Cannot complete assessment: Exactly 10 questions must be answered (currently answered: ${userMessages.length}/10).`);
      }

      // Collect all 10 user responses from DB
      const userResponses = Array.from({ length: 10 }, (_, i) => i + 1).map((qNum) => {
        const uMsg = userMessages.find((m) => m.question_number === qNum);
        const aiMsg = latestFull?.messages.find((m) => m.speaker === 'ai' && m.question_number === qNum);
        return {
          question_number: qNum,
          question: aiMsg ? aiMsg.message : (CANONICAL_QUESTIONS[qNum] || `Question ${qNum}`),
          response: uMsg ? (uMsg.raw_transcript || uMsg.message) : '',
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
      response: shortResponse,
      spoken_text: spokenText,
      next_question: isLastQuestion ? '' : nextQuestion,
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

    // Prioritize OpenRouter if key exists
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
    const recentTurns = history.slice(-4);
    for (const turn of recentTurns) {
      formattedMessages.push({
        role: turn.speaker === 'user' ? 'user' : 'assistant',
        content: turn.message,
      });
    }

    const nextQNum = questionNumber + 1;
    const targetNextQ = CANONICAL_QUESTIONS[nextQNum] || '';

    // Add current user turn with explicit question progression instruction
    formattedMessages.push({
      role: 'user',
      content: `[Current Question ${questionNumber}/10]: "${currentQuestion}"\n[Learner Spoken Answer]: "${rawTranscript}"\n${
        isLastQuestion
          ? '[Instruction]: This is Question 10. Give a 1-sentence friendly goodbye (e.g. "Good question! I have to go now. See you!"), set next_question: null, and set conversation_complete: true.'
          : `[Instruction]: Give a 1-sentence short reaction (e.g. "Nice!"), then ask Question ${nextQNum} (target: "${targetNextQ}"). Keep the question short and direct without explanations! Set conversation_complete: false.`
      }`,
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
            temperature: 0.6,
            max_tokens: 300,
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
        const parsed = this.parseLlmJson(content, isLastQuestion, nextQNum);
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

  private parseLlmJson(rawText: string, isLastQuestion: boolean, nextQNum: number): AssessmentLlmOutput | null {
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

      // Determine next question: fallback to canonical question if empty and not last question
      let nextQ = typeof parsed.next_question === 'string' ? parsed.next_question.trim() : '';
      if (!isLastQuestion && !nextQ) {
        nextQ = CANONICAL_QUESTIONS[nextQNum] || '';
      }

      return {
        response: parsed.response.trim(),
        feedback,
        next_question: isLastQuestion ? null : nextQ,
        // Enforce conversation_complete ONLY if isLastQuestion
        conversation_complete: isLastQuestion,
      };
    } catch {
      return null;
    }
  }

  private generateFallbackLlmOutput(questionNumber: number, rawTranscript: string, isLastQuestion: boolean): AssessmentLlmOutput {
    if (isLastQuestion) {
      return {
        response: "Good question! I have to go now. See you soon!",
        feedback: [],
        next_question: null,
        conversation_complete: true,
      };
    }

    const nextQNum = questionNumber + 1;
    const nextQ = CANONICAL_QUESTIONS[nextQNum] || "What else would you like to share?";

    const shortReplies: Record<number, string> = {
      1: "Nice!",
      2: "That sounds good.",
      3: "Cool!",
      4: "Sounds like a busy day.",
      5: "Great plans!",
      6: "That's wonderful.",
      7: "What a great destination!",
      8: "Good job solving that.",
      9: "Interesting thought!",
    };

    const reply = shortReplies[questionNumber] || "Nice!";

    return {
      response: reply,
      feedback: [],
      next_question: nextQ,
      conversation_complete: false,
    };
  }
}

export const assessmentService = new AssessmentService();
