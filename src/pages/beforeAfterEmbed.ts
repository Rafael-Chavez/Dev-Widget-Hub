export interface ComparisonImage {
  src: string;
  width: number;
  height: number;
}

export type ComparisonOrientation = 'horizontal' | 'vertical';

export const comparisonAspectRatios = {
  auto: null,
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
  '4:5': 4 / 5,
  '9:16': 9 / 16,
} as const;

export interface ComparisonFraming {
  aspectRatio: keyof typeof comparisonAspectRatios;
  imageFit: 'cover' | 'contain';
  beforePosition: ComparisonImagePosition;
  afterPosition: ComparisonImagePosition;
  beforeZoom: number;
  afterZoom: number;
  beforeRotation: number;
  afterRotation: number;
}

export interface ComparisonImagePosition {
  x: number;
  y: number;
}

export const comparisonOffsetLimit = 50;
export const comparisonZoom = { min: 50, max: 300, initial: 100 };
export const comparisonRotationLimit = 180;
const center: ComparisonImagePosition = { x: 0, y: 0 };
export const defaultComparisonFraming: ComparisonFraming = {
  aspectRatio: 'auto', imageFit: 'cover', beforePosition: center, afterPosition: center,
  beforeZoom: comparisonZoom.initial, afterZoom: comparisonZoom.initial,
  beforeRotation: 0, afterRotation: 0,
};

export function isComparisonAspectRatio(value: unknown): value is ComparisonFraming['aspectRatio'] {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(comparisonAspectRatios, value);
}

export function isComparisonImageFit(value: unknown): value is ComparisonFraming['imageFit'] {
  return value === 'cover' || value === 'contain';
}

export function isComparisonOffset(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= comparisonOffsetLimit;
}

export function isComparisonZoom(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= comparisonZoom.min && value <= comparisonZoom.max;
}

export function isComparisonRotation(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= comparisonRotationLimit;
}

export function comparisonRatio({ width, height }: ComparisonImage, ratio = defaultComparisonFraming.aspectRatio): number {
  return comparisonAspectRatios[ratio] ?? Math.min(2, Math.max(0.75, width / height));
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function renderImage(
  image: ComparisonImage, label: string, side: 'before' | 'after', position: ComparisonImagePosition, zoom: number, rotation: number,
): string {
  const x = isComparisonOffset(position.x) ? position.x : 0;
  const y = isComparisonOffset(position.y) ? position.y : 0;
  const scale = isComparisonZoom(zoom) ? zoom / 100 : 1;
  const angle = isComparisonRotation(rotation) ? rotation : 0;
  // Scale and rotate around the image center before applying the chosen offset.
  return `<div class="dwh-comparison-image dwh-comparison-${side}">
    <img src="${escapeHtml(image.src)}" alt="${label}" style="transform:translate(${x}%,${y}%) rotate(${angle}deg) scale(${scale})">
  </div>`;
}

const styles = `
.dwh-image-comparison {
  position: relative; isolation: isolate; overflow: hidden; box-sizing: border-box;
  width: 100%; margin: 0; direction: ltr; writing-mode: horizontal-tb; background: #e2e8f0;
}
.dwh-image-comparison .dwh-comparison-image { position: absolute; inset: 0; }
.dwh-image-comparison img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none;
  margin: 0; object-fit: var(--dwh-comparison-fit, cover); object-position: center; transform-origin: center;
}
.dwh-image-comparison .dwh-comparison-before {
  clip-path: inset(0 calc(100% - var(--dwh-comparison-position)) 0 0);
}
.dwh-image-comparison .dwh-comparison-after {
  clip-path: inset(0 0 0 var(--dwh-comparison-position));
}
.dwh-image-comparison .dwh-comparison-label {
  position: absolute; top: .75rem; max-width: calc(50% - 1.5rem);
  padding: .35rem .6rem; border-radius: .35rem; color: #fff; background: #0f172a;
  font: 600 .875rem/1.3 system-ui, sans-serif; overflow-wrap: anywhere; pointer-events: none;
}
.dwh-image-comparison .dwh-comparison-before-label { left: .75rem; }
.dwh-image-comparison .dwh-comparison-after-label { right: .75rem; }
.dwh-image-comparison .dwh-comparison-divider {
  position: absolute; inset-block: 0; left: var(--dwh-comparison-position);
  width: 2px; transform: translateX(-50%); background: #fff;
  box-shadow: 0 0 0 1px #0f172a; pointer-events: none;
}
.dwh-image-comparison .dwh-comparison-handle {
  position: absolute; top: 50%; left: clamp(19px, var(--dwh-comparison-position), calc(100% - 19px));
  display: grid; width: 38px; height: 38px; place-items: center; box-sizing: border-box;
  transform: translate(-50%, -50%); border: 1px solid #94a3b8; border-radius: 50%;
  background: #fff; color: #0f172a; font: 700 20px/1 system-ui, sans-serif;
  box-shadow: 0 2px 8px #0f172a40; pointer-events: none;
}
.dwh-image-comparison .dwh-comparison-range {
  position: absolute; z-index: 1; inset: 0; box-sizing: border-box; width: 100%; height: 100%;
  margin: 0; padding: 0; opacity: 0; cursor: ew-resize; appearance: none; touch-action: pan-y;
}
.dwh-image-comparison .dwh-comparison-range::-webkit-slider-thumb {
  appearance: none; width: 1px; height: 1px;
}
.dwh-image-comparison .dwh-comparison-range::-moz-range-thumb {
  width: 1px; height: 1px; border: 0;
}
.dwh-image-comparison .dwh-comparison-range:focus-visible ~ .dwh-comparison-handle {
  outline: 3px solid #1d4ed8; outline-offset: 2px;
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-before {
  clip-path: inset(0 0 calc(100% - var(--dwh-comparison-position)) 0);
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-after {
  clip-path: inset(var(--dwh-comparison-position) 0 0 0);
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-after-label {
  inset: auto auto .75rem .75rem;
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-divider {
  inset: var(--dwh-comparison-position) 0 auto;
  height: 2px; width: auto; transform: translateY(-50%);
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-handle {
  left: 50%; top: clamp(19px, var(--dwh-comparison-position), calc(100% - 19px));
}
.dwh-image-comparison[data-orientation="vertical"] .dwh-comparison-range {
  /* Keep the areas beside the handle available for normal vertical page scrolling. */
  inset: 0 auto 0 50%; width: 44px; transform: translateX(-50%);
  writing-mode: vertical-lr; cursor: ns-resize; touch-action: none;
}
`;

export function renderBeforeAfter(
  before: ComparisonImage,
  after: ComparisonImage,
  beforeLabel: string,
  afterLabel: string,
  startPosition: number,
  orientation: ComparisonOrientation = 'horizontal',
  {
    aspectRatio, imageFit, beforePosition = defaultComparisonFraming.beforePosition, afterPosition = defaultComparisonFraming.afterPosition,
    beforeZoom, afterZoom, beforeRotation, afterRotation,
  }: ComparisonFraming = defaultComparisonFraming,
): string {
  const beforeText = escapeHtml(beforeLabel.trim());
  const afterText = escapeHtml(afterLabel.trim());
  const vertical = orientation === 'vertical';
  const position = Number.isFinite(startPosition) ? Math.max(0, Math.min(100, Math.round(startPosition))) : 50;

  return `<!-- Dev Widget Hub Before & After Slider -->
<style>${styles}</style>
<section class="dwh-image-comparison" data-orientation="${vertical ? 'vertical' : 'horizontal'}" aria-label="Before and after comparison" style="aspect-ratio:${comparisonRatio(before, aspectRatio)};--dwh-comparison-fit:${imageFit};--dwh-comparison-position:${position}%">
  ${renderImage(before, beforeText || 'Before image', 'before', beforePosition, beforeZoom, beforeRotation)}
  ${renderImage(after, afterText || 'After image', 'after', afterPosition, afterZoom, afterRotation)}
  <input class="dwh-comparison-range" type="range" min="0" max="100" value="${position}" aria-label="Before image visibility" aria-orientation="${vertical ? 'vertical' : 'horizontal'}" aria-valuetext="${position}% before">
  ${beforeText ? `<span class="dwh-comparison-label dwh-comparison-before-label" aria-hidden="true">${beforeText}</span>` : ''}
  ${afterText ? `<span class="dwh-comparison-label dwh-comparison-after-label" aria-hidden="true">${afterText}</span>` : ''}
  <span class="dwh-comparison-divider" aria-hidden="true"></span>
  <span class="dwh-comparison-handle" aria-hidden="true">${vertical ? '&#8597;' : '&#8596;'}</span>
</section>
<script>
  (function () {
    const comparison = document.currentScript.previousElementSibling;
    const range = comparison.querySelector('.dwh-comparison-range');
    range.addEventListener('input', function () {
      comparison.style.setProperty('--dwh-comparison-position', range.value + '%');
      range.setAttribute('aria-valuetext', range.value + '% before');
    });
  })();
</script>`;
}
