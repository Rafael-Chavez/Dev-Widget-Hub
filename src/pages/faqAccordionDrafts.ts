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
  defaultOpenQuestionIds?: string[];
  defaultOpenCategoryIds?: string[];
  showSearch?: boolean;
  showBulkControls?: boolean;
  rowStyle?: 'cards' | 'dividers' | 'accent';
  columns?: 1 | 2;
}

export interface FAQDraft {
  id: string;
  name: string;
  updatedAt: number;
  settings: FAQSettings;
}

const prefix = 'decostudio:faq-accordion-draft:v1:';
const testPrefix = 'decostudio:faq-accordion-test:v1:';
const backupFormat = 'decostudio.faq-accordion-drafts';
const backupVersion = 1;
export const faqDraftNameLimit = 80;

export function createFAQId() {
  return globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function faqDraftUrl(id: string) {
  return '/faq-accordion?draft=' + encodeURIComponent(id);
}

export function faqEmbedTestUrl(id: string, payload?: string | null) {
  const path = '/faq-accordion/test?widget=' + encodeURIComponent(id);
  return payload ? path + '#' + new URLSearchParams({ preview: payload }) : path;
}

export function saveFAQEmbedTest(id: string, settings: FAQSettings, draftId?: string) {
  localStorage.setItem(testPrefix + id, JSON.stringify({ settings, draftId }));
}

export function readFAQEmbedTest(id: string) {
  try {
    if (!isFAQId(id)) return null;
    const snapshot: unknown = JSON.parse(localStorage.getItem(testPrefix + id) ?? 'null');
    if (!isRecord(snapshot) || !isFAQSettings(snapshot.settings)) return null;
    return { settings: snapshot.settings, draftId: isFAQId(snapshot.draftId) ? snapshot.draftId : undefined };
  } catch {
    return null;
  }
}

export function getFAQOpeningDefaults(settings: FAQSettings, useCategories = settings.useCategories) {
  const { categories, faqs, defaultOpenQuestionIds, defaultOpenCategoryIds } = settings;
  const questionIds = new Set<string>();
  const categoryIds = new Set<string>();
  if (defaultOpenQuestionIds === undefined && defaultOpenCategoryIds === undefined) {
    if (settings.defaultOpen) {
      const category = useCategories ? categories.find((group) => group.faqs.length > 0) : undefined;
      const first = useCategories ? category?.faqs[0] : faqs[0];
      if (first) questionIds.add(first.id);
      if (category) categoryIds.add(category.id);
    }
    return { questionIds, categoryIds };
  }

  const chosenQuestions = new Set(defaultOpenQuestionIds);
  const chosenCategories = new Set(defaultOpenCategoryIds);
  if (useCategories) {
    categories.forEach((category) => {
      if (chosenCategories.has(category.id)) categoryIds.add(category.id);
      category.faqs.forEach(({ id }) => {
        if (!chosenQuestions.has(id)) return;
        questionIds.add(id);
        categoryIds.add(category.id);
      });
    });
  } else {
    faqs.forEach(({ id }) => { if (chosenQuestions.has(id)) questionIds.add(id); });
  }
  return { questionIds, categoryIds };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isFAQId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z\d_-]+$/i.test(value);
}

function isOptionalIdList(value: unknown) {
  return value === undefined || (Array.isArray(value) && value.every(isFAQId) && new Set(value).size === value.length);
}

function isItem(value: unknown): value is FAQItem {
  return isRecord(value) && isFAQId(value.id) && typeof value.question === 'string' && typeof value.answer === 'string';
}

function isCategory(value: unknown): value is FAQCategory {
  return isRecord(value) && isFAQId(value.id) && typeof value.name === 'string' &&
    Array.isArray(value.faqs) && value.faqs.every(isItem);
}

export function isFAQSettings(value: unknown): value is FAQSettings {
  if (!isRecord(value) || typeof value.title !== 'string' ||
      (value.titleTag !== 'h1' && value.titleTag !== 'h2' && value.titleTag !== 'h3' && value.titleTag !== 'p') ||
      typeof value.borderRadius !== 'number' || !Number.isInteger(value.borderRadius) ||
      value.borderRadius < 0 || value.borderRadius > 30 ||
      !Array.isArray(value.faqs) || !value.faqs.every(isItem) ||
      !Array.isArray(value.categories) || !value.categories.every(isCategory)) return false;

  const colors = [value.accentColor, value.bgColor, value.textColor, value.questionColor];
  const switches = [value.useCategories, value.showIcon, value.allowMultipleOpen, value.defaultOpen];
  const ids = value.faqs.map(({ id }) => id);
  for (const category of value.categories) {
    ids.push(category.id);
    for (const faq of category.faqs) ids.push(faq.id);
  }
  return colors.every((color) => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) &&
    switches.every((setting) => typeof setting === 'boolean') && new Set(ids).size === ids.length &&
    (value.showSearch === undefined || typeof value.showSearch === 'boolean') &&
    (value.showBulkControls === undefined || typeof value.showBulkControls === 'boolean') &&
    (value.rowStyle === undefined || value.rowStyle === 'cards' || value.rowStyle === 'dividers' || value.rowStyle === 'accent') &&
    (value.columns === undefined || value.columns === 1 || value.columns === 2) &&
    isOptionalIdList(value.defaultOpenQuestionIds) && isOptionalIdList(value.defaultOpenCategoryIds);
}

function normalizeDraft(draft: unknown): FAQDraft | null {
  if (!isRecord(draft) || !isFAQId(draft.id) || typeof draft.name !== 'string' || !draft.name.trim() ||
      draft.name.length > faqDraftNameLimit || typeof draft.updatedAt !== 'number' ||
      !Number.isFinite(draft.updatedAt) || !isFAQSettings(draft.settings)) return null;
  return { id: draft.id, name: draft.name, updatedAt: draft.updatedAt, settings: draft.settings };
}

export function readFAQDraft(id: string): FAQDraft | null {
  try {
    if (!isFAQId(id)) return null;
    const raw = localStorage.getItem(prefix + id);
    if (raw === null) return null;
    const draft = normalizeDraft(JSON.parse(raw));
    return draft?.id === id ? draft : null;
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
  if (!isFAQId(id) || !trimmedName || trimmedName.length > faqDraftNameLimit || !isFAQSettings(settings)) {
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

export function createFAQDraftBackup(drafts: FAQDraft[]): string {
  return JSON.stringify({ format: backupFormat, version: backupVersion, drafts }, null, 2);
}

export function importFAQDraftBackup(text: string): { imported: number; skipped: number; failed: number } {
  let backup: unknown;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose an FAQ Accordion draft backup.');
  }
  if (!isRecord(backup) || backup.format !== backupFormat || !Array.isArray(backup.drafts)) {
    throw new Error('This file is not a DecoStudio FAQ Accordion draft backup.');
  }
  if (backup.version !== backupVersion) throw new Error('This FAQ Accordion backup version is not supported.');

  const drafts: FAQDraft[] = [];
  const ids = new Set<string>();
  for (const value of backup.drafts) {
    const draft = normalizeDraft(value);
    if (!draft || ids.has(draft.id)) {
      throw new Error('This backup contains an invalid or duplicate draft. No drafts were imported.');
    }
    ids.add(draft.id);
    drafts.push(draft);
  }

  const result = { imported: 0, skipped: 0, failed: 0 };
  for (const draft of drafts) {
    const key = prefix + draft.id;
    try {
      if (localStorage.getItem(key) !== null) {
        result.skipped++;
      } else {
        localStorage.setItem(key, JSON.stringify(draft));
        result.imported++;
      }
    } catch {
      result.failed++;
    }
  }
  return result;
}
