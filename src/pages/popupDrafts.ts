import { popupPresets, PopupPreset, PopupSettings } from './popupEmbed';

export interface PopupDraft {
  id: string;
  name: string;
  updatedAt: number;
  preset: PopupPreset;
  settings: Record<PopupPreset, PopupSettings>;
}

const prefix = 'decostudio:popup-draft:v1:';
const backupFormat = 'decostudio.popup-drafts';
const backupVersion = 1;
export const popupDraftNameLimit = 80;

export function createPopupDraftId(): string {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function popupDraftUrl(id: string): string {
  return '/popup-widget?draft=' + encodeURIComponent(id);
}

function readSettings(value: unknown, preset: PopupPreset): PopupSettings {
  const defaults = popupPresets[preset];
  if (!value || typeof value !== 'object') return { ...defaults };
  const stored = value as Record<string, unknown>;
  const result = { ...defaults };

  function restore<Key extends keyof PopupSettings>(key: Key) {
    const candidate = stored[key];
    if (typeof candidate === typeof defaults[key]) result[key] = candidate as PopupSettings[Key];
  }

  (Object.keys(defaults) as (keyof PopupSettings)[]).forEach(restore);
  if (stored.delaySeconds === null) result.delaySeconds = NaN;
  if (stored.dismissalCooldownDays === null) result.dismissalCooldownDays = NaN;
  if (!['modal', 'left-pane', 'right-pane', 'sticky-bar'].includes(result.layout)) result.layout = defaults.layout;
  if (!['delay', 'click', 'exit'].includes(result.trigger)) result.trigger = defaults.trigger;
  if (!['copy', 'link', 'dismiss'].includes(result.buttonAction)) result.buttonAction = defaults.buttonAction;
  if (!['hide', 'follow-up'].includes(result.countdownAction)) result.countdownAction = defaults.countdownAction;
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isPreset(value: unknown): value is PopupPreset {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(popupPresets, value);
}

function normalizeDraft(value: unknown, id: string): PopupDraft | null {
  if (!isRecord(value) || value.id !== id || typeof value.name !== 'string' || !value.name.trim()
    || typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt) || !isPreset(value.preset)) return null;

  const settings = isRecord(value.settings) ? value.settings : {};
  return {
    id,
    name: value.name,
    updatedAt: value.updatedAt,
    preset: value.preset,
    settings: {
      coupon: readSettings(settings.coupon, 'coupon'),
      announcement: readSettings(settings.announcement, 'announcement'),
      countdown: readSettings(settings.countdown, 'countdown'),
      newsletter: readSettings(settings.newsletter, 'newsletter'),
    },
  };
}

function decodeDraft(id: string, raw: string | null): PopupDraft | null {
  if (!raw) return null;
  try {
    return normalizeDraft(JSON.parse(raw), id);
  } catch {
    return null;
  }
}

export function readPopupDraft(id: string): PopupDraft | null {
  try {
    return decodeDraft(id, localStorage.getItem(prefix + id));
  } catch {
    return null;
  }
}

export function listPopupDrafts(): PopupDraft[] {
  try {
    const drafts: PopupDraft[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const draft = readPopupDraft(key.slice(prefix.length));
      if (draft) drafts.push(draft);
    }
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function writePopupDraft(input: Omit<PopupDraft, 'id' | 'updatedAt'>, id?: string): PopupDraft {
  const name = input.name.trim();
  if (!name || name.length > popupDraftNameLimit) throw new Error('Invalid popup draft name');
  const draft = { ...input, name, id: id ?? createPopupDraftId(), updatedAt: Date.now() };
  localStorage.setItem(prefix + draft.id, JSON.stringify(draft));
  return draft;
}

export function createPopupDraftBackup(drafts: PopupDraft[]): string {
  return JSON.stringify({ format: backupFormat, version: backupVersion, drafts }, null, 2);
}

function validBackupSettings(settings: unknown, activePreset: PopupPreset): boolean {
  if (!isRecord(settings) || !isRecord(settings[activePreset])) return false;
  return Object.entries(settings).every(([preset, value]) => {
    if (!isPreset(preset) || !isRecord(value)) return false;
    const restored = readSettings(value, preset);
    return Object.entries(value).every(([key, field]) => {
      if (!Object.prototype.hasOwnProperty.call(restored, key)) return false;
      const restoredField = restored[key as keyof PopupSettings];
      return field === restoredField || (field === null && Number.isNaN(restoredField));
    });
  });
}

export function importPopupDraftBackup(text: string): { imported: number; skipped: number; failed: number } {
  let backup: unknown;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose a popup draft backup.');
  }
  if (!isRecord(backup) || backup.format !== backupFormat || !Array.isArray(backup.drafts)) {
    throw new Error('This file is not a DecoStudio popup draft backup.');
  }
  if (backup.version !== backupVersion) throw new Error('This popup draft backup version is not supported.');

  const drafts: PopupDraft[] = [];
  const ids = new Set<string>();
  for (const value of backup.drafts as unknown[]) {
    const draft = isRecord(value) && typeof value.id === 'string' && /^[a-z0-9_-]+$/i.test(value.id)
      ? normalizeDraft(value, value.id) : null;
    if (!draft || !isRecord(value) || ids.has(draft.id) || draft.name.length > popupDraftNameLimit
      || !validBackupSettings(value.settings, draft.preset)) {
      throw new Error('This backup contains an invalid or duplicate draft. No drafts were imported.');
    }
    ids.add(draft.id);
    drafts.push(draft);
  }

  const result = { imported: 0, skipped: 0, failed: 0 };
  for (const draft of drafts) {
    const key = prefix + draft.id;
    try {
      if (localStorage.getItem(key) !== null) result.skipped++;
      else {
        localStorage.setItem(key, JSON.stringify(draft));
        result.imported++;
      }
    } catch {
      result.failed++;
    }
  }
  return result;
}
