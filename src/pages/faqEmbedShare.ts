import { isFAQSettings, type FAQItem, type FAQSettings } from './faqAccordionDrafts';
import { safeFAQAnswer } from './faqAccordionEmbed';

// Bound the work of opening a link and keep the preview in a single URL.
const maxPayloadLength = 32_000;
const version = '1.';
const previewFields = [
  'title', 'titleTag', 'faqs', 'categories', 'useCategories', 'id', 'name', 'question', 'answer',
  'accentColor', 'bgColor', 'textColor', 'questionColor', 'borderRadius', 'showIcon', 'allowMultipleOpen',
  'defaultOpen', 'defaultOpenQuestionIds', 'defaultOpenCategoryIds', 'showSearch', 'showBulkControls',
  'rowStyle', 'columns',
];

export function createFAQPreviewPayload(settings: FAQSettings) {
  const visibleAnswer = (faq: FAQItem) => ({ ...faq, answer: safeFAQAnswer(faq.answer) });
  const visibleSettings = {
    ...settings,
    faqs: settings.useCategories ? [] : settings.faqs.map(visibleAnswer),
    categories: settings.useCategories ? settings.categories.map((category) => ({
      ...category, faqs: category.faqs.map(visibleAnswer),
    })) : [],
  };
  const bytes = new TextEncoder().encode(JSON.stringify(visibleSettings, previewFields));
  if (bytes.length > Math.floor((maxPayloadLength - version.length) * 3 / 4)) return null;
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return version + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function readFAQPreviewPayload(payload: string) {
  if (payload.length > maxPayloadLength || !/^1\.[a-z\d_-]+$/i.test(payload)) return null;

  try {
    const binary = atob(payload.slice(version.length).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const settings: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return isFAQSettings(settings) ? settings : null;
  } catch {
    return null;
  }
}
