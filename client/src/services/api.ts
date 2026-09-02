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
