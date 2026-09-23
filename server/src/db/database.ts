import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

export interface AssessmentSessionRecord {
  id: string;
  user_id?: string | null;
  started_at: string;
  completed_at?: string | null;
  total_questions: number;
  cefr_level?: string | null;
  status: 'started' | 'completed' | 'failed';
}

export interface AssessmentMessageRecord {
  id: string;
  session_id: string;
  question_number: number;
  speaker: 'ai' | 'user';
  message: string;
  timestamp: string;
  raw_transcript?: string | null;
  ai_response?: string | null;
  processing_status: string;
}

export interface CorrectionFeedbackRecord {
  id: string;
  message_id: string;
  original_text: string;
  corrected_text: string;
  explanation: string;
  feedback_type: string;
  start_position?: number | null;
  end_position?: number | null;
}

export interface AssessmentClassificationRecord {
  id: string;
  session_id: string;
  predicted_cefr: string;
  model_name: string;
  model_version?: string | null;
  classified_at: string;
}

export interface FullSessionData {
  session: AssessmentSessionRecord;
  messages: Array<AssessmentMessageRecord & { feedback: CorrectionFeedbackRecord[] }>;
  classification?: AssessmentClassificationRecord | null;
}

class DatabaseService {
  private db: DatabaseSync;

  constructor() {
    const prismaDir = path.resolve(__dirname, '../../prisma');
    if (!fs.existsSync(prismaDir)) {
      fs.mkdirSync(prismaDir, { recursive: true });
    }
    const dbPath = path.join(prismaDir, 'dev.db');
    this.db = new DatabaseSync(dbPath);
    this.initTables();
  }

  private initTables() {
    this.db.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS AssessmentSession (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        started_at TEXT NOT NULL,
        completed_at TEXT,
        total_questions INTEGER DEFAULT 10,
        cefr_level TEXT,
        status TEXT DEFAULT 'started'
      );

      CREATE TABLE IF NOT EXISTS AssessmentMessage (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        question_number INTEGER NOT NULL,
        speaker TEXT NOT NULL,
        message TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        raw_transcript TEXT,
        ai_response TEXT,
        processing_status TEXT DEFAULT 'completed',
        FOREIGN KEY (session_id) REFERENCES AssessmentSession(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS CorrectionFeedback (
        id TEXT PRIMARY KEY,
        message_id TEXT NOT NULL,
        original_text TEXT NOT NULL,
        corrected_text TEXT NOT NULL,
        explanation TEXT NOT NULL,
        feedback_type TEXT NOT NULL,
        start_position INTEGER,
        end_position INTEGER,
        FOREIGN KEY (message_id) REFERENCES AssessmentMessage(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS AssessmentClassification (
        id TEXT PRIMARY KEY,
        session_id TEXT UNIQUE NOT NULL,
        predicted_cefr TEXT NOT NULL,
        model_name TEXT NOT NULL,
        model_version TEXT,
        classified_at TEXT NOT NULL,
        FOREIGN KEY (session_id) REFERENCES AssessmentSession(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_msg_session ON AssessmentMessage(session_id, question_number);
      CREATE INDEX IF NOT EXISTS idx_fb_message ON CorrectionFeedback(message_id);
    `);
  }

  // Session operations
  createSession(userId?: string): AssessmentSessionRecord {
    const id = `sess_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO AssessmentSession (id, user_id, started_at, total_questions, status)
      VALUES (?, ?, ?, 10, 'started')
    `);
    stmt.run(id, userId || null, now);

    return {
      id,
      user_id: userId || null,
      started_at: now,
      completed_at: null,
      total_questions: 10,
      cefr_level: null,
      status: 'started',
    };
  }

  getSession(sessionId: string): AssessmentSessionRecord | null {
    const stmt = this.db.prepare('SELECT * FROM AssessmentSession WHERE id = ?');
    const result = stmt.get(sessionId) as any;
    if (!result) return null;
    return {
      id: result.id,
      user_id: result.user_id,
      started_at: result.started_at,
      completed_at: result.completed_at,
      total_questions: result.total_questions,
      cefr_level: result.cefr_level,
      status: result.status,
    };
  }

  completeSession(sessionId: string, cefrLevel: string): void {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE AssessmentSession
      SET status = 'completed', completed_at = ?, cefr_level = ?
      WHERE id = ?
    `);
    stmt.run(now, cefrLevel, sessionId);
  }

  // Message operations
  saveMessage(data: {
    sessionId: string;
    questionNumber: number;
    speaker: 'ai' | 'user';
    message: string;
    rawTranscript?: string;
    aiResponse?: string;
  }): AssessmentMessageRecord {
    const id = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO AssessmentMessage (id, session_id, question_number, speaker, message, timestamp, raw_transcript, ai_response, processing_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'completed')
    `);
    stmt.run(
      id,
      data.sessionId,
      data.questionNumber,
      data.speaker,
      data.message,
      now,
      data.rawTranscript || null,
      data.aiResponse || null
    );

    return {
      id,
      session_id: data.sessionId,
      question_number: data.questionNumber,
      speaker: data.speaker,
      message: data.message,
      timestamp: now,
      raw_transcript: data.rawTranscript || null,
      ai_response: data.aiResponse || null,
      processing_status: 'completed',
    };
  }

  // Feedback operations
  saveFeedback(data: {
    messageId: string;
    originalText: string;
    correctedText: string;
    explanation: string;
    feedbackType: string;
    startPosition?: number;
    endPosition?: number;
  }): CorrectionFeedbackRecord {
    const id = `fb_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const stmt = this.db.prepare(`
      INSERT INTO CorrectionFeedback (id, message_id, original_text, corrected_text, explanation, feedback_type, start_position, end_position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      data.messageId,
      data.originalText,
      data.correctedText,
      data.explanation,
      data.feedbackType,
      data.startPosition ?? null,
      data.endPosition ?? null
    );

    return {
      id,
      message_id: data.messageId,
      original_text: data.originalText,
      corrected_text: data.correctedText,
      explanation: data.explanation,
      feedback_type: data.feedbackType,
      start_position: data.startPosition ?? null,
      end_position: data.endPosition ?? null,
    };
  }

  // Classification operations
  saveClassification(data: {
    sessionId: string;
    predictedCefr: string;
    modelName: string;
    modelVersion?: string;
  }): AssessmentClassificationRecord {
    const id = `cls_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO AssessmentClassification (id, session_id, predicted_cefr, model_name, model_version, classified_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      data.sessionId,
      data.predictedCefr,
      data.modelName,
      data.modelVersion || null,
      now
    );

    return {
      id,
      session_id: data.sessionId,
      predicted_cefr: data.predictedCefr,
      model_name: data.modelName,
      model_version: data.modelVersion || null,
      classified_at: now,
    };
  }

  // Full Session Retrieval
  getFullSession(sessionId: string): FullSessionData | null {
    const session = this.getSession(sessionId);
    if (!session) return null;

    const msgStmt = this.db.prepare(`
      SELECT * FROM AssessmentMessage
      WHERE session_id = ?
      ORDER BY question_number ASC, timestamp ASC
    `);
    const messages = msgStmt.all(sessionId) as any[];

    const fbStmt = this.db.prepare(`
      SELECT * FROM CorrectionFeedback
      WHERE message_id = ?
    `);

    const enrichedMessages = messages.map((msg) => {
      const feedback = (fbStmt.all(msg.id) as unknown as CorrectionFeedbackRecord[]) || [];
      return {
        ...msg,
        feedback,
      };
    });

    const clsStmt = this.db.prepare(`
      SELECT * FROM AssessmentClassification
      WHERE session_id = ?
    `);
    const rawCls = clsStmt.get(sessionId);
    const classification = rawCls ? (rawCls as unknown as AssessmentClassificationRecord) : null;

    return {
      session,
      messages: enrichedMessages,
      classification,
    };
  }
}

export const dbService = new DatabaseService();
