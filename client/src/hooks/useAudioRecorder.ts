import { useState, useRef, useCallback } from 'react';
import { getSupportedMimeType } from '../services/audio';

export interface UseAudioRecorderReturn {
  isRecording: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<Blob | null>;
  audioBlob: Blob | null;
  error: string | null;
  clearError: () => void;
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const startRecording = useCallback(async () => {
    setError(null);
    setAudioBlob(null);
    audioChunksRef.current = [];

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser environment.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      const mimeType = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(200); // Record in 200ms slices
      setIsRecording(true);
      console.log('[VOICE-1] Recording started');
    } catch (err: any) {
      console.error('[useAudioRecorder] Mic access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Please allow microphone access to talk with your tutor.');
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found on your device.');
      } else {
        setError('Could not start microphone recording. Please check browser permissions.');
      }
    }
  }, []);

  const stopRecording = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const mediaRecorder = mediaRecorderRef.current;

      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        setIsRecording(false);
        resolve(null);
        return;
      }

      mediaRecorder.onstop = () => {
        console.log('[VOICE-2] Recording stopped');
        const mimeType = mediaRecorder.mimeType || getSupportedMimeType();
        const blob = new Blob(audioChunksRef.current, { type: mimeType });

        console.log('[VOICE-3] Audio blob created:', {
          size: blob.size,
          type: blob.type,
        });

        // Clean up microphone tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        mediaRecorderRef.current = null;
        setIsRecording(false);

        if (blob.size === 0) {
          console.warn('[VOICE-3] Recorded audio blob size is 0 bytes.');
          setAudioBlob(null);
          resolve(null);
        } else {
          setAudioBlob(blob);
          resolve(blob);
        }
      };

      mediaRecorder.stop();
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob,
    error,
    clearError,
  };
}
