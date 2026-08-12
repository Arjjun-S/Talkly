import { TUTOR_VOICE_CONFIG } from '../data/tutorConfig';

export interface TTSProvider {
  speak(text: string): Promise<void>;
  stop(): void;
  isSpeaking(): boolean;
}

export class BrowserTTSProvider implements TTSProvider {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentlySpeaking: boolean = false;
  private voice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.initVoice();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.initVoice();
      }
    }
  }

  private initVoice() {
    if (!this.synth) return;
    const voices = this.synth.getVoices();
    if (!voices.length) return;

    // Preference: English (US or UK) female or natural sounding voices first
    const preferredVoices = voices.filter(
      (v) =>
        v.lang.startsWith('en') &&
        (v.name.includes('Samantha') ||
          v.name.includes('Karen') ||
          v.name.includes('Victoria') ||
          v.name.includes('Google US English') ||
          v.name.includes('Natural') ||
          v.name.includes('en-US') ||
          v.name.includes('en-GB'))
    );

    const fallbackEnglish = voices.filter((v) => v.lang.startsWith('en'));

    this.voice = preferredVoices[0] || fallbackEnglish[0] || voices[0] || null;
  }

  speak(text: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.synth) {
        console.warn('[TTS] SpeechSynthesis API not supported in this browser environment.');
        return resolve();
      }

      // Cancel any ongoing speech
      this.stop();

      const utterance = new SpeechSynthesisUtterance(text);
      this.currentUtterance = utterance;

      if (!this.voice) {
        this.initVoice();
      }

      if (this.voice) {
        utterance.voice = this.voice;
      }

      utterance.lang = TUTOR_VOICE_CONFIG.language;
      utterance.rate = TUTOR_VOICE_CONFIG.rate;
      utterance.pitch = TUTOR_VOICE_CONFIG.pitch;
      utterance.volume = TUTOR_VOICE_CONFIG.volume;

      utterance.onstart = () => {
        this.currentlySpeaking = true;
      };

      utterance.onend = () => {
        this.currentlySpeaking = false;
        this.currentUtterance = null;
        resolve();
      };

      utterance.onerror = (event) => {
        console.error('[TTS SpeechSynthesis Error]:', event);
        this.currentlySpeaking = false;
        this.currentUtterance = null;
        // Resolve cleanly so avatar state doesn't get stuck if synth errors
        resolve();
      };

      // Workaround for Chrome bug where long speech synth pauses mid-sentence
      this.synth.speak(utterance);
    });
  }

  stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
    this.currentlySpeaking = false;
    this.currentUtterance = null;
  }

  isSpeaking(): boolean {
    return this.currentlySpeaking || Boolean(this.synth?.speaking);
  }
}

export const defaultTTSProvider = new BrowserTTSProvider();
