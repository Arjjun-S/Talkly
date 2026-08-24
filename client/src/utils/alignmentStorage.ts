import defaultConfig from '../config/characterAlignment.json';

export interface TransformConfig {
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export interface CharacterAlignmentConfig {
  faceBody: TransformConfig;
  eyes: TransformConfig;
  eyebrows: TransformConfig;
  mouthClosed: TransformConfig;
  mouthTalking: TransformConfig;
}

export type AssetLayerKey = keyof CharacterAlignmentConfig;

const LOCAL_STORAGE_KEY = 'ai_tutor_character_alignment_config';

export function getAlignmentConfig(): CharacterAlignmentConfig {
  if (typeof window === 'undefined') return defaultConfig;

  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        faceBody: { ...defaultConfig.faceBody, ...parsed.faceBody },
        eyes: { ...defaultConfig.eyes, ...parsed.eyes },
        eyebrows: { ...defaultConfig.eyebrows, ...parsed.eyebrows },
        mouthClosed: { ...defaultConfig.mouthClosed, ...parsed.mouthClosed },
        mouthTalking: { ...defaultConfig.mouthTalking, ...parsed.mouthTalking },
      };
    }
  } catch (e) {
    console.warn('[alignmentStorage] Failed to read from localStorage:', e);
  }

  return defaultConfig;
}

export async function saveAlignmentConfig(config: CharacterAlignmentConfig): Promise<boolean> {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(config));

    // Persist to server config file if backend dev server is running
    await fetch('/api/tutor/alignment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    }).catch(() => {
      // Ignore if offline or server endpoint not hit
    });

    return true;
  } catch (e) {
    console.error('[alignmentStorage] Save error:', e);
    return false;
  }
}

export function exportAlignmentConfig(config: CharacterAlignmentConfig): void {
  const jsonStr = JSON.stringify(config, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'characterAlignment.json';
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedConfig(jsonStr: string): CharacterAlignmentConfig | null {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') return null;

    return {
      faceBody: {
        x: Number(parsed.faceBody?.x || 0),
        y: Number(parsed.faceBody?.y || 0),
        scale: Number(parsed.faceBody?.scale || 1),
        rotation: Number(parsed.faceBody?.rotation || 0),
      },
      eyes: {
        x: Number(parsed.eyes?.x || 0),
        y: Number(parsed.eyes?.y || 0),
        scale: Number(parsed.eyes?.scale || 1),
        rotation: Number(parsed.eyes?.rotation || 0),
      },
      eyebrows: {
        x: Number(parsed.eyebrows?.x || 0),
        y: Number(parsed.eyebrows?.y || 0),
        scale: Number(parsed.eyebrows?.scale || 1),
        rotation: Number(parsed.eyebrows?.rotation || 0),
      },
      mouthClosed: {
        x: Number(parsed.mouthClosed?.x || 0),
        y: Number(parsed.mouthClosed?.y || 0),
        scale: Number(parsed.mouthClosed?.scale || 1),
        rotation: Number(parsed.mouthClosed?.rotation || 0),
      },
      mouthTalking: {
        x: Number(parsed.mouthTalking?.x || 0),
        y: Number(parsed.mouthTalking?.y || 0),
        scale: Number(parsed.mouthTalking?.scale || 1),
        rotation: Number(parsed.mouthTalking?.rotation || 0),
      },
    };
  } catch {
    return null;
  }
}
