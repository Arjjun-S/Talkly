import { execFile, execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';

export interface TranscribeResult {
  success: boolean;
  transcript?: string;
  error?: string;
}

export class WhisperService {
  private binaryPath: string | null = null;
  private modelPath: string | null = null;

  constructor() {
    this.initPaths();
  }

  public initPaths(): void {
    const candidateBaseDirs = [
      path.resolve(process.cwd(), 'services/stt/whisper/whisper.cpp'),
      path.resolve(process.cwd(), 'server/services/stt/whisper/whisper.cpp'),
      path.resolve(__dirname, '../../services/stt/whisper/whisper.cpp'),
      path.resolve(__dirname, '../../../services/stt/whisper/whisper.cpp'),
    ];

    let baseDir = candidateBaseDirs[0];
    for (const dir of candidateBaseDirs) {
      if (fs.existsSync(dir)) {
        baseDir = dir;
        break;
      }
    }

    const candidateBinaries = [
      path.join(baseDir, 'build/bin/whisper-cli'),
      path.join(baseDir, 'whisper-cli'),
      path.join(baseDir, 'build/bin/main'),
      path.join(baseDir, 'main'),
    ];

    for (const bin of candidateBinaries) {
      if (fs.existsSync(bin)) {
        this.binaryPath = bin;
        break;
      }
    }

    const candidateModel = path.join(baseDir, 'models/ggml-tiny.en.bin');
    if (fs.existsSync(candidateModel)) {
      this.modelPath = candidateModel;
    }
  }

  public isAvailable(): boolean {
    this.initPaths();
    return Boolean(this.binaryPath && this.modelPath);
  }

  public getBinaryPath(): string | null {
    this.initPaths();
    return this.binaryPath;
  }

  public getModelPath(): string | null {
    this.initPaths();
    return this.modelPath;
  }

  private getFfmpegExecutable(): string {
    if (ffmpegInstaller && ffmpegInstaller.path && fs.existsSync(ffmpegInstaller.path)) {
      return ffmpegInstaller.path;
    }
    return 'ffmpeg';
  }

  async transcribe(buffer: Buffer, originalMimeType?: string): Promise<TranscribeResult> {
    this.initPaths();

    if (!this.binaryPath || !this.modelPath) {
      console.error('[VOICE-5] Whisper binary or model file missing.', {
        binaryPath: this.binaryPath,
        modelPath: this.modelPath,
        cwd: process.cwd(),
      });
      return {
        success: false,
        error: 'Local Whisper engine is not ready. Please run scripts/setup-whisper.sh first.',
      };
    }

    const uniqueId = crypto.randomBytes(6).toString('hex');
    const tempDir = path.resolve(__dirname, '../../temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const ext = originalMimeType?.includes('wav') ? 'wav' : 'webm';
    const inputPath = path.join(tempDir, `recording_${uniqueId}.${ext}`);
    const wavPath = path.join(tempDir, `recording_${uniqueId}_16k.wav`);

    try {
      // 1. Save buffer to temporary file
      fs.writeFileSync(inputPath, buffer);
      console.log(`[VOICE-4] Saved temporary audio recording to ${inputPath} (${buffer.length} bytes, type: ${originalMimeType})`);

      // 2. Convert to 16kHz mono 16-bit PCM WAV for whisper.cpp
      const convertSuccess = this.convertTo16kPcmWav(inputPath, wavPath);
      if (!convertSuccess) {
        throw new Error('Failed to convert audio recording to 16kHz mono WAV format.');
      }

      console.log('[VOICE-5] Whisper transcription started (local Intel CPU inference)...');

      // 3. Execute whisper-cli binary with ggml-tiny.en.bin in CPU mode (-ng)
      const rawText = await this.runWhisperCli(this.binaryPath, this.modelPath, wavPath);
      console.log('[VOICE-6] Whisper transcription finished');

      // 4. Preserve raw hesitations/fillers ("ah", "uh", "um", repeated phrases)
      const transcript = this.cleanWhisperOutput(rawText);

      console.log(`[VOICE-7] Transcript received: "${transcript}"`);

      return {
        success: true,
        transcript,
      };
    } catch (err: any) {
      console.error('[WhisperService Error]:', err?.message || err);
      return {
        success: false,
        error: err?.message || 'Local speech transcription failed.',
      };
    } finally {
      // Clean up temporary audio files
      try {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
      } catch (e) {
        console.warn('[WhisperService] Failed to clean temp files:', e);
      }
    }
  }

  private convertTo16kPcmWav(inputPath: string, outputPath: string): boolean {
    const ffmpegBin = this.getFfmpegExecutable();

    // 1. Try bundled ffmpeg installer binary (handles webm, ogg, opus, mp4, wav, flac, etc.)
    try {
      execSync(`"${ffmpegBin}" -y -i "${inputPath}" -ar 16000 -ac 1 -c:a pcm_s16le "${outputPath}"`, {
        stdio: 'pipe',
      });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
        return true;
      }
    } catch (ffErr: any) {
      console.warn('[WhisperService] Bundled ffmpeg failed:', ffErr?.message || ffErr);
    }

    // 2. Try macOS native afconvert fallback
    try {
      execSync(`/usr/bin/afconvert -f WAVE -c 1 -d LEI16@16000 "${inputPath}" "${outputPath}"`, {
        stdio: 'pipe',
      });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
        return true;
      }
    } catch (afErr) {
      console.warn('[WhisperService] afconvert fallback failed:', afErr);
    }

    // 3. Fallback: If input is already WAV, copy directly
    if (inputPath.endsWith('.wav') && fs.existsSync(inputPath)) {
      fs.copyFileSync(inputPath, outputPath);
      return true;
    }

    return false;
  }

  private runWhisperCli(binPath: string, modelPath: string, wavPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = [
        '-m', modelPath,
        '-f', wavPath,
        '-l', 'en',
        '-nt',
        '--no-timestamps',
        '-ng', // No GPU acceleration (CPU mode for Intel Mac)
        '-t', '4', // 4 CPU threads
      ];

      execFile(binPath, args, { maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
        if (error) {
          console.error('[Whisper CLI execution error]:', stderr || error.message);
          return reject(error);
        }
        resolve(stdout || '');
      });
    });
  }

  private cleanWhisperOutput(rawText: string): string {
    if (!rawText) return '';

    // Remove any leftover timestamps like [00:00.000 --> 00:02.000]
    let text = rawText.replace(/\[\d{2}:\d{2}\.\d{3}\s*-->\s*\d{2}:\d{2}\.\d{3}\]/g, '');

    // Normalize spacing without removing filler words (ah, uh, um, etc.)
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  }
}
