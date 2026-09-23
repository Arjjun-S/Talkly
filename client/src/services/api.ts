import { ConversationTurn, TutorResponse } from '../types/conversation';

export async function generateTutorResponseApi(conversation: ConversationTurn[]): Promise<TutorResponse> {
  const response = await fetch('/api/tutor/respond', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ conversation }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Tutor service error' }));
    throw new Error(errorData.error || `Tutor response failed with status ${response.status}`);
  }

  const data: TutorResponse = await response.json();
  return data;
}

export async function checkBackendHealthApi(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    return res.ok;
  } catch {
    return false;
  }
}

export async function startAssessmentApi(userId?: string): Promise<{ sessionId: string; questionNumber: number; initialQuestion: string }> {
  const response = await fetch('/api/assessment/start', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to start assessment' }));
    throw new Error(errorData.error || 'Failed to start assessment');
  }

  return response.json();
}

export async function respondAssessmentApi(params: {
  sessionId: string;
  questionNumber: number;
  rawTranscript: string;
  currentQuestion: string;
}): Promise<{
  response: string;
  spoken_text: string;
  next_question: string;
  question_number: number;
  conversation_complete: boolean;
  feedback: any[];
  classification?: any;
}> {
  const response = await fetch('/api/assessment/respond', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to process answer' }));
    throw new Error(errorData.error || 'Failed to process answer');
  }

  return response.json();
}

export async function getAssessmentSessionApi(sessionId: string): Promise<any> {
  const response = await fetch(`/api/assessment/session/${sessionId}`);
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to fetch session' }));
    throw new Error(errorData.error || 'Failed to fetch session');
  }
  return response.json();
}
