import defaultConfig from './characterAlignment.json';
import {
  getAlignmentConfig,
  saveAlignmentConfig,
  exportAlignmentConfig,
  parseImportedConfig,
  CharacterAlignmentConfig,
  TransformConfig,
  AssetLayerKey,
} from '../utils/alignmentStorage';

export {
  defaultConfig,
  getAlignmentConfig,
  saveAlignmentConfig,
  exportAlignmentConfig,
  parseImportedConfig,
};

export type { CharacterAlignmentConfig, TransformConfig, AssetLayerKey };
