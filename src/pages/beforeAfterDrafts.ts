import type { ComparisonImage } from './beforeAfterEmbed';
import { createImageDraftStore } from './imageDraftStore';

export type ComparisonUpload = ComparisonImage & { name: string };

export interface BeforeAfterDraftContent {
  before?: ComparisonUpload;
  after?: ComparisonUpload;
  labels: { before: string; after: string };
  startPosition: number;
}

export const beforeAfterDrafts = createImageDraftStore<BeforeAfterDraftContent>('decostudio-before-after-slider');
