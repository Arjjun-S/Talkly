import { ConversationTurn, TutorResponse } from './conversation';

export interface TranscribeResponse {
  transcript: string;
  error?: string;
}

export interface RespondPayload {
  conversation: ConversationTurn[];
}

export interface RespondResponse extends TutorResponse {
  error?: string;
}
