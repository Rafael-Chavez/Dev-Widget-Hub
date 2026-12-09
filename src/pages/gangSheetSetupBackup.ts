import { normalizeGangSheetSetup } from './gangSheetSetups';
import type { SavedGangSheetSetup } from './gangSheetSetups';

const format = 'decostudio.deconetwork-setups';
const version = 1;

export function createGangSheetSetupBackup(setups: SavedGangSheetSetup[]) {
  return JSON.stringify({ format, version, setups }, null, 2);
}

export function parseGangSheetSetupBackup(text: string): SavedGangSheetSetup[] {
  let backup: unknown;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose a DecoNetwork setup backup.');
  }

  if (!backup || typeof backup !== 'object' || !('format' in backup) || backup.format !== format ||
      !('setups' in backup) || !Array.isArray(backup.setups)) {
    throw new Error('Choose a Dev Widget Hub DecoNetwork setup backup.');
  }
  if (!('version' in backup) || backup.version !== version) {
    throw new Error('This DecoNetwork setup backup version is not supported.');
  }

  const ids = new Set<string>();
  return backup.setups.map((entry: unknown) => {
    const setup = normalizeGangSheetSetup(entry);
    if (!setup || ids.has(setup.id)) {
      throw new Error('The backup contains an invalid or duplicate setup. No setups were imported.');
    }
    ids.add(setup.id);
    return setup;
  });
}
