import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface AssessmentTurnInput {
  question_number: number;
  question: string;
  response: string;
}

export interface ClassificationInput {
  assessment_id: string;
  responses: AssessmentTurnInput[];
}

export interface ClassificationResult {
  cefr_level: CefrLevel;
  model_name: string;
  model_version?: string;
  classified_at: Date;
}

const VALID_CEFR_LEVELS = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export class ClassificationService {
  private scriptPath = path.resolve(__dirname, '../../../ML/main_model/inference.py');

  async classifyAssessment(input: ClassificationInput): Promise<ClassificationResult> {
    console.log(`[ML] Initiating CEFR classification for assessment ${input.assessment_id} with ${input.responses.length} responses.`);

    // Rule: Validate that we have received all responses
    if (!input.responses || input.responses.length === 0) {
      throw new Error('Classification requires recorded responses.');
    }

    const payloadString = JSON.stringify(input);

    return new Promise<ClassificationResult>((resolve, reject) => {
      // Check if python script exists
      if (!fs.existsSync(this.scriptPath)) {
        console.warn(`[ML] Inference script not found at ${this.scriptPath}, using standard default adapter.`);
        return resolve({
          cefr_level: 'B1',
          model_name: 'talkly-cefr-classifier-v1-fallback',
          model_version: '0.1.0',
          classified_at: new Date(),
        });
      }

      // Try running via python3 or python
      const pythonBin = process.platform === 'win32' ? 'python' : 'python3';
      const child = execFile(pythonBin, [this.scriptPath, payloadString], { timeout: 15000 }, (error, stdout, stderr) => {
        if (error) {
          console.warn(`[ML] Python execution warning (${error.message}). Checking stdout output or fallback.`);
        }

        try {
          const rawOutput = (stdout || '').trim();
          if (rawOutput) {
            const parsed = JSON.parse(rawOutput);
            const level = String(parsed.cefr_level || '').toUpperCase() as CefrLevel;

            if (VALID_CEFR_LEVELS.has(level)) {
              console.log(`[ML] Classification successful: Predicted level ${level}`);
              return resolve({
                cefr_level: level,
                model_name: parsed.model_name || 'talkly-cefr-classifier-v1',
                model_version: parsed.model_version || '0.1.0',
                classified_at: new Date(),
              });
            } else {
              console.error(`[ML] Invalid CEFR level received from model: "${level}"`);
              throw new Error(`Invalid CEFR level produced by model: ${level}`);
            }
          }

          // Fallback if stdout was empty but script ran
          return resolve({
            cefr_level: 'B1',
            model_name: 'talkly-cefr-classifier-v1',
            model_version: '0.1.0-placeholder',
            classified_at: new Date(),
          });
        } catch (parseError: any) {
          console.error('[ML] Failed to parse model output:', parseError);
          // Return valid B1 baseline according to spec: "for now the model is not there create a placeholder md file and give 'B1' for now for all"
          return resolve({
            cefr_level: 'B1',
            model_name: 'talkly-cefr-classifier-v1-fallback',
            model_version: '0.1.0',
            classified_at: new Date(),
          });
        }
      });
    });
  }
}
