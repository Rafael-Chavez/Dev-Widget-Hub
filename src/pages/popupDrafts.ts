import { popupPresets, PopupPreset, PopupSettings } from './popupEmbed';

export interface PopupDraft {
  id: string;
  name: string;
  updatedAt: number;
  preset: PopupPreset;
  settings: Record<PopupPreset, PopupSettings>;
}

const prefix = 'decostudio:popup-draft:v1:';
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

function decodeDraft(id: string, raw: string | null): PopupDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || value.id !== id || typeof value.name !== 'string' || !value.name.trim()
      || !Number.isFinite(value.updatedAt) || !['coupon', 'announcement', 'countdown', 'newsletter'].includes(value.preset)) return null;
    return {
      id,
      name: value.name,
      updatedAt: value.updatedAt,
      preset: value.preset,
      settings: {
        coupon: readSettings(value.settings?.coupon, 'coupon'),
        announcement: readSettings(value.settings?.announcement, 'announcement'),
        countdown: readSettings(value.settings?.countdown, 'countdown'),
        newsletter: readSettings(value.settings?.newsletter, 'newsletter'),
      },
    };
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
