import { comparisonImageSizeLimit, comparisonImageTypes, comparisonLabelLimit } from './beforeAfterDrafts';
import type { BeforeAfterDraft, ComparisonUpload } from './beforeAfterDrafts';
import {
  defaultComparisonFraming, isComparisonAspectRatio, isComparisonImageFit,
  isComparisonOffset, isComparisonRotation, isComparisonZoom,
} from './beforeAfterEmbed';
import type { ComparisonImagePosition } from './beforeAfterEmbed';
import { imageDraftNameLimit } from './imageDraftStore';

const format = 'decostudio.before-after-slider-drafts';
const version = 1;

export function createBeforeAfterBackup(drafts: BeforeAfterDraft[]): string {
  return JSON.stringify({ format, version, drafts }, null, 2);
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function parseImage(value: unknown): ComparisonUpload | null {
  if (!record(value)) return null;
  const { src, name, width, height } = value;
  if (typeof src !== 'string' || typeof name !== 'string' || !name ||
      !positiveInteger(width) || !positiveInteger(height)) return null;

  const encoded = /^data:(image\/[a-z]+);base64,([a-z\d+/]+={0,2})$/i.exec(src);
  if (!encoded || encoded[0] !== src || !comparisonImageTypes.includes(encoded[1]) || encoded[2].length % 4 !== 0) {
    return null;
  }
  const payload = encoded[2];
  const padding = payload.endsWith('==') ? 2 : payload.endsWith('=') ? 1 : 0;
  if (payload.length / 4 * 3 - padding > comparisonImageSizeLimit) return null;
  return { src, name, width, height };
}

function parsePosition(value: unknown): ComparisonImagePosition | null {
  if (!record(value) || !isComparisonOffset(value.x) || !isComparisonOffset(value.y)) return null;
  return { x: value.x, y: value.y };
}

function parseDraft(value: unknown): BeforeAfterDraft | null {
  if (!record(value) || !record(value.info) || !record(value.content)) return null;
  const { id, name, updatedAt } = value.info;
  const {
    before, after, labels, startPosition, orientation = 'horizontal',
    aspectRatio = defaultComparisonFraming.aspectRatio, imageFit = defaultComparisonFraming.imageFit,
    beforePosition = defaultComparisonFraming.beforePosition, afterPosition = defaultComparisonFraming.afterPosition,
    beforeZoom = defaultComparisonFraming.beforeZoom, afterZoom = defaultComparisonFraming.afterZoom,
    beforeRotation = defaultComparisonFraming.beforeRotation, afterRotation = defaultComparisonFraming.afterRotation,
  } = value.content;
  if (typeof id !== 'string' || !/^[\w.-]+$/.test(id) ||
      typeof name !== 'string' || !name.trim() || name.length > imageDraftNameLimit ||
      typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) ||
      typeof startPosition !== 'number' || !Number.isInteger(startPosition) || startPosition < 0 || startPosition > 100 ||
      (orientation !== 'horizontal' && orientation !== 'vertical') ||
      !isComparisonAspectRatio(aspectRatio) || !isComparisonImageFit(imageFit) ||
      !isComparisonZoom(beforeZoom) || !isComparisonZoom(afterZoom) ||
      !isComparisonRotation(beforeRotation) || !isComparisonRotation(afterRotation) ||
      !record(labels) || typeof labels.before !== 'string' || typeof labels.after !== 'string' ||
      labels.before.length > comparisonLabelLimit || labels.after.length > comparisonLabelLimit) return null;

  const beforeImage = before === undefined ? undefined : parseImage(before);
  const afterImage = after === undefined ? undefined : parseImage(after);
  const beforeAlignment = parsePosition(beforePosition);
  const afterAlignment = parsePosition(afterPosition);
  if (beforeImage === null || afterImage === null || !beforeAlignment || !afterAlignment) return null;

  return {
    info: { id, name, updatedAt },
    content: {
      before: beforeImage, after: afterImage, labels: { before: labels.before, after: labels.after },
      startPosition, orientation, aspectRatio, imageFit, beforePosition: beforeAlignment, afterPosition: afterAlignment,
      beforeZoom, afterZoom, beforeRotation, afterRotation,
    },
  };
}

export function parseBeforeAfterBackup(text: string): BeforeAfterDraft[] {
  let backup: unknown;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose a Before & After Slider backup.');
  }
  if (!record(backup) || backup.format !== format || !Array.isArray(backup.drafts)) {
    throw new Error('Choose a Dev Widget Hub Before & After Slider backup.');
  }
  if (backup.version !== version) throw new Error('This Before & After Slider backup version is not supported.');

  const ids = new Set<string>();
  return backup.drafts.map((entry: unknown) => {
    const draft = parseDraft(entry);
    if (!draft || ids.has(draft.info.id)) {
      throw new Error('The backup contains an invalid or duplicate draft. No drafts were imported.');
    }
    ids.add(draft.info.id);
    return draft;
  });
}
