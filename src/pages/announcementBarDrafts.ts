import type { AnnouncementSettings } from './announcementBarEmbed';

export interface AnnouncementBarDraft {
  id: string;
  name: string;
  updatedAt: number;
  templateName: string;
  settings: AnnouncementSettings;
}

const prefix = 'decostudio:announcement-bar-draft:v1:';
export const announcementDraftNameLimit = 80;

export function createAnnouncementBarId(): string {
  return globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function announcementDraftUrl(id: string): string {
  return '/announcement-bar?draft=' + encodeURIComponent(id);
}

const storedChoices: Partial<Record<keyof AnnouncementSettings, string[]>> = {
  position: ['top', 'bottom'],
  bgType: ['solid', 'gradient', 'image'],
  actionType: ['none', 'link', 'button', 'form'],
  visualElement: ['none', 'badge', 'icon', 'image', 'countdown'],
  displaySchedule: ['always', 'first-visit', 'time-limited'],
};

function restoreSettings(stored: Record<string, unknown>, defaults: AnnouncementSettings): AnnouncementSettings {
  const settings = { ...defaults };

  function restore<Key extends keyof AnnouncementSettings>(key: Key) {
    const value = stored[key];
    const choices = storedChoices[key];
    if (typeof value === typeof defaults[key] && (!choices || (typeof value === 'string' && choices.includes(value)))) {
      settings[key] = value as AnnouncementSettings[Key];
    }
  }

  (Object.keys(defaults) as Array<keyof AnnouncementSettings>).forEach(restore);
  if (!Number.isFinite(settings.scheduleDays)) settings.scheduleDays = defaults.scheduleDays;
  return settings;
}

export function readAnnouncementDraft(id: string, defaults: AnnouncementSettings): AnnouncementBarDraft | null {
  try {
    if (!/^[a-z\d_-]+$/i.test(id)) return null;
    const raw = localStorage.getItem(prefix + id);
    if (!raw) return null;
    const draft = JSON.parse(raw);
    if (!draft || draft.id !== id || typeof draft.name !== 'string' || !draft.name.trim() ||
        draft.name.length > announcementDraftNameLimit || !Number.isFinite(draft.updatedAt) ||
        typeof draft.templateName !== 'string' || !draft.settings || typeof draft.settings !== 'object' ||
        Array.isArray(draft.settings)) return null;
    return {
      id, name: draft.name, updatedAt: draft.updatedAt, templateName: draft.templateName,
      settings: restoreSettings(draft.settings, defaults),
    };
  } catch {
    return null;
  }
}

export function listAnnouncementDrafts(defaults: AnnouncementSettings): AnnouncementBarDraft[] {
  try {
    const drafts: AnnouncementBarDraft[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const draft = readAnnouncementDraft(key.slice(prefix.length), defaults);
      if (draft) drafts.push(draft);
    }
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function writeAnnouncementDraft(input: Omit<AnnouncementBarDraft, 'updatedAt'>): AnnouncementBarDraft {
  const name = input.name.trim();
  if (!name || name.length > announcementDraftNameLimit) throw new Error('Invalid draft name');
  const draft = { ...input, name, updatedAt: Date.now() };
  localStorage.setItem(prefix + draft.id, JSON.stringify(draft));
  return draft;
}

export function copyAnnouncementDraftName(name: string, drafts: AnnouncementBarDraft[]): string {
  const existingNames = new Set(drafts.map((draft) => draft.name));
  let copy = 1;
  let label: string;
  do {
    const suffix = copy === 1 ? ' (copy)' : ' (copy ' + copy + ')';
    label = name.slice(0, announcementDraftNameLimit - suffix.length).trimEnd() + suffix;
    copy++;
  } while (existingNames.has(label));
  return label;
}
