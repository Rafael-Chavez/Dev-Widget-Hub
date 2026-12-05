import type { ComparisonFraming, ComparisonImage, ComparisonOrientation } from './beforeAfterEmbed';
import { createImageDraftStore } from './imageDraftStore';
import type { ImageDraft } from './imageDraftStore';

export type ComparisonUpload = ComparisonImage & { name: string };

export interface BeforeAfterDraftContent extends Partial<ComparisonFraming> {
  before?: ComparisonUpload;
  after?: ComparisonUpload;
  labels: { before: string; after: string };
  startPosition: number;
  orientation?: ComparisonOrientation;
}

export type BeforeAfterDraft = ImageDraft<BeforeAfterDraftContent>;
export const comparisonImageSizeLimit = 5 * 1024 * 1024;
export const comparisonImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const comparisonLabelLimit = 60;

export const beforeAfterDrafts = createImageDraftStore<BeforeAfterDraftContent>('decostudio-before-after-slider');
