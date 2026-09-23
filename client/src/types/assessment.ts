export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface CorrectionFeedback {
  id: string;
  message_id: string;
  original_text: string;
  corrected_text: string;
  explanation: string;
  feedback_type: string;
  start_position?: number | null;
  end_position?: number | null;
}

export interface AssessmentMessage {
  id: string;
  session_id: string;
  question_number: number;
  speaker: 'ai' | 'user';
  message: string;
  timestamp: string;
  raw_transcript?: string | null;
  ai_response?: string | null;
  processing_status: string;
  feedback?: CorrectionFeedback[];
}

export interface AssessmentClassification {
  id: string;
  session_id: string;
  predicted_cefr: CefrLevel | string;
  model_name: string;
  model_version?: string | null;
  classified_at: string;
}

export interface AssessmentSession {
  id: string;
  user_id?: string | null;
  started_at: string;
  completed_at?: string | null;
  total_questions: number;
  cefr_level?: string | null;
  status: 'started' | 'completed' | 'failed';
}

export interface FullSessionData {
  session: AssessmentSession;
  messages: AssessmentMessage[];
  classification?: AssessmentClassification | null;
}

export interface StartAssessmentResponse {
  sessionId: string;
  questionNumber: number;
  initialQuestion: string;
}

export interface RespondAssessmentResponse {
  response: string;
  spoken_text: string;
  next_question: string;
  question_number: number;
  conversation_complete: boolean;
  feedback: CorrectionFeedback[];
  classification?: AssessmentClassification | null;
}
