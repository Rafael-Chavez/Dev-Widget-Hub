export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface FAQCategory {
  id: string;
  name: string;
  faqs: FAQItem[];
}

export interface FAQSettings {
  title: string;
  titleTag: 'h1' | 'h2' | 'h3' | 'p';
  faqs: FAQItem[];
  categories: FAQCategory[];
  useCategories: boolean;
  accentColor: string;
  bgColor: string;
  textColor: string;
  questionColor: string;
  borderRadius: number;
  showIcon: boolean;
  allowMultipleOpen: boolean;
  defaultOpen: boolean;
}

export interface FAQDraft {
  id: string;
  name: string;
  updatedAt: number;
  settings: FAQSettings;
}

const prefix = 'decostudio:faq-accordion-draft:v1:';
export const faqDraftNameLimit = 80;

export function createFAQId() {
  return globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function faqDraftUrl(id: string) {
  return '/faq-accordion?draft=' + encodeURIComponent(id);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z\d_-]+$/i.test(value);
}

function isItem(value: unknown): value is FAQItem {
  return isRecord(value) && isId(value.id) && typeof value.question === 'string' && typeof value.answer === 'string';
}

function isCategory(value: unknown): value is FAQCategory {
  return isRecord(value) && isId(value.id) && typeof value.name === 'string' &&
    Array.isArray(value.faqs) && value.faqs.every(isItem);
}

function isSettings(value: unknown): value is FAQSettings {
  if (!isRecord(value) || typeof value.title !== 'string' ||
      (value.titleTag !== 'h1' && value.titleTag !== 'h2' && value.titleTag !== 'h3' && value.titleTag !== 'p') ||
      typeof value.borderRadius !== 'number' || !Number.isInteger(value.borderRadius) ||
      value.borderRadius < 0 || value.borderRadius > 30 ||
      !Array.isArray(value.faqs) || !value.faqs.every(isItem) ||
      !Array.isArray(value.categories) || !value.categories.every(isCategory)) return false;

  const colors = [value.accentColor, value.bgColor, value.textColor, value.questionColor];
  const switches = [value.useCategories, value.showIcon, value.allowMultipleOpen, value.defaultOpen];
  return colors.every((color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) &&
    switches.every((setting) => typeof setting === 'boolean');
}

export function readFAQDraft(id: string): FAQDraft | null {
  try {
    if (!isId(id)) return null;
    const raw = localStorage.getItem(prefix + id);
    if (raw === null) return null;
    const draft: unknown = JSON.parse(raw);
    if (!isRecord(draft) || draft.id !== id || typeof draft.name !== 'string' || !draft.name.trim() ||
        draft.name.length > faqDraftNameLimit || typeof draft.updatedAt !== 'number' ||
        !Number.isFinite(draft.updatedAt) || !isSettings(draft.settings)) return null;
    return { id, name: draft.name, updatedAt: draft.updatedAt, settings: draft.settings };
  } catch {
    return null;
  }
}

export function listFAQDrafts(): FAQDraft[] {
  try {
    const drafts: FAQDraft[] = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const draft = readFAQDraft(key.slice(prefix.length));
      if (draft) drafts.push(draft);
    }
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function saveFAQDraft(id: string, name: string, settings: FAQSettings): FAQDraft {
  const trimmedName = name.trim();
  if (!isId(id) || !trimmedName || trimmedName.length > faqDraftNameLimit || !isSettings(settings)) {
    throw new Error('Invalid FAQ draft');
  }
  const draft = { id, name: trimmedName, updatedAt: Date.now(), settings };
  localStorage.setItem(prefix + id, JSON.stringify(draft));
  return draft;
}

export function findFAQCopyName(name: string, drafts: FAQDraft[]) {
  const names = new Set(drafts.map((draft) => draft.name));
  for (let index = 1; ; index++) {
    const suffix = index === 1 ? ' (copy)' : ' (copy ' + index + ')';
    const candidate = name.slice(0, faqDraftNameLimit - suffix.length).trimEnd() + suffix;
    if (!names.has(candidate)) return candidate;
  }
}
