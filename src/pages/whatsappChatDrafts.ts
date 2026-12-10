import type { WhatsAppAppearance, WhatsAppShortcut } from './standaloneWidgetEmbeds';

export interface WhatsAppDraftSettings {
  phone: string;
  message: string;
  appearance: WhatsAppAppearance;
  shortcuts: WhatsAppShortcut[];
}

export interface WhatsAppDraft {
  id: string;
  name: string;
  updatedAt: number;
  settings: WhatsAppDraftSettings;
}

const prefix = 'decostudio:whatsapp-chat-draft:v1:';
export const whatsAppDraftNameLimit = 80;

export function createWhatsAppDraftId() {
  return globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function whatsAppDraftUrl(id: string) {
  return '/whatsapp-chat?draft=' + encodeURIComponent(id);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isColor(value: unknown) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

function isSettings(value: unknown): value is WhatsAppDraftSettings {
  if (!isRecord(value) || !isRecord(value.appearance)) return false;
  const { phone, message, appearance, shortcuts } = value;
  const { label, welcome, position, background, foreground } = appearance;
  return typeof phone === 'string' && typeof message === 'string' &&
    typeof label === 'string' && typeof welcome === 'string' &&
    (position === 'inline' || position === 'bottom-left' || position === 'bottom-right') &&
    isColor(background) && isColor(foreground) && Array.isArray(shortcuts) &&
    shortcuts.every(shortcut => isRecord(shortcut) && typeof shortcut.label === 'string' && typeof shortcut.message === 'string');
}

export function readWhatsAppDraft(id: string): WhatsAppDraft | null {
  try {
    if (!/^[a-z\d_-]+$/i.test(id)) return null;
    const value: unknown = JSON.parse(localStorage.getItem(prefix + id) ?? 'null');
    if (!isRecord(value) || value.id !== id || typeof value.name !== 'string' || !value.name.trim() ||
      value.name.length > whatsAppDraftNameLimit || typeof value.updatedAt !== 'number' ||
      !Number.isFinite(value.updatedAt) || !isSettings(value.settings)) return null;
    return { id, name: value.name, updatedAt: value.updatedAt, settings: value.settings };
  } catch {
    return null;
  }
}

export function listWhatsAppDrafts() {
  try {
    const drafts: WhatsAppDraft[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const draft = readWhatsAppDraft(key.slice(prefix.length));
      if (draft) drafts.push(draft);
    }
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function writeWhatsAppDraft(input: Omit<WhatsAppDraft, 'updatedAt'>): WhatsAppDraft {
  const name = input.name.trim();
  if (!name || name.length > whatsAppDraftNameLimit) throw new Error('Invalid draft name');
  const draft = { ...input, name, updatedAt: Date.now() };
  localStorage.setItem(prefix + draft.id, JSON.stringify(draft));
  return draft;
}

export function copyWhatsAppDraftName(name: string, drafts: WhatsAppDraft[]) {
  const existingNames = new Set(drafts.map(draft => draft.name));
  let label: string;
  let copy = 1;
  do {
    const suffix = copy === 1 ? ' (copy)' : ` (copy ${copy})`;
    label = name.slice(0, whatsAppDraftNameLimit - suffix.length).trimEnd() + suffix;
    copy++;
  } while (existingNames.has(label));
  return label;
}
