import { deflateSync, Inflate } from 'fflate';
import { isFAQSettings, type FAQItem, type FAQSettings } from './faqAccordionDrafts';
import { safeFAQAnswer } from './faqAccordionEmbed';

// Keep the URL portable and bound how much data a shared link can unpack.
const maxPayloadLength = 32_000;
const maxSnapshotBytes = 256 * 1024;
const compressionThreshold = 3_000;
const plainVersion = '1.';
const compressedVersion = '2.';
const previewFields = [
  'title', 'titleTag', 'faqs', 'categories', 'useCategories', 'id', 'name', 'question', 'answer',
  'accentColor', 'bgColor', 'textColor', 'questionColor', 'borderRadius', 'showIcon', 'allowMultipleOpen',
  'defaultOpen', 'defaultOpenQuestionIds', 'defaultOpenCategoryIds', 'showSearch', 'showBulkControls',
  'rowStyle', 'columns',
];

function encodePayload(version: string, bytes: Uint8Array) {
  if (Math.ceil(bytes.length * 4 / 3) + version.length > maxPayloadLength) return null;
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return version + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeCompressedSnapshot(bytes: Uint8Array) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';
  const inflater = new Inflate((chunk) => {
    size += chunk.length;
    if (size > maxSnapshotBytes) throw new Error('FAQ snapshot is too large');
    json += decoder.decode(chunk, { stream: true });
  });

  // Check the expanded size between small input chunks.
  for (let offset = 0; offset < bytes.length; offset += 1024) {
    const end = offset + 1024;
    inflater.push(bytes.subarray(offset, end), end >= bytes.length);
  }
  return json + decoder.decode();
}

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
  if (bytes.length > maxSnapshotBytes) return null;
  if (bytes.length > compressionThreshold) {
    const compressed: Uint8Array = deflateSync(bytes);
    if (compressed.length < bytes.length) return encodePayload(compressedVersion, compressed);
  }
  return encodePayload(plainVersion, bytes);
}

export function readFAQPreviewPayload(payload: string) {
  if (payload.length > maxPayloadLength || !/^[12]\.[a-z\d_-]+$/i.test(payload)) return null;

  try {
    const binary = atob(payload.slice(2).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json = payload.startsWith(compressedVersion)
      ? decodeCompressedSnapshot(bytes)
      : new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const settings: unknown = JSON.parse(json);
    return isFAQSettings(settings) ? settings : null;
  } catch {
    return null;
  }
}
