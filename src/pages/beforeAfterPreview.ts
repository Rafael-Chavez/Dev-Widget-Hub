import { comparisonOffsetLimit } from './beforeAfterEmbed';
import type { ComparisonImagePosition } from './beforeAfterEmbed';

export const alignmentOpacityMessage = 'dwh-after-image-opacity';
export const alignmentPositionMessage = 'dwh-after-image-position';
export const defaultAlignmentOpacity = 50;

const alignmentStyles = `<style>
  .dwh-alignment-preview .dwh-image-comparison[data-orientation] .dwh-comparison-image { clip-path: none; }
  .dwh-alignment-preview .dwh-comparison-after {
    opacity: var(--dwh-after-opacity, ${defaultAlignmentOpacity / 100});
    cursor: grab; touch-action: none; user-select: none;
  }
  .dwh-alignment-preview .dwh-comparison-after[data-dragging] { cursor: grabbing; }
  .dwh-alignment-preview .dwh-image-comparison > :not(.dwh-comparison-image) { display: none; }
</style>`;

const alignmentScript = `<script>
  window.addEventListener('message', function (event) {
    if (event.source !== window.parent || event.data?.type !== '${alignmentOpacityMessage}') return;
    const opacity = event.data.value;
    if (typeof opacity === 'number' && opacity >= 0 && opacity <= 100) {
      document.body.style.setProperty('--dwh-after-opacity', opacity / 100);
    }
  });

  (function () {
    const layer = document.querySelector('.dwh-comparison-after');
    const image = layer.querySelector('img');
    const origin = { x: Number(document.body.dataset.afterX), y: Number(document.body.dataset.afterY) };
    let position = origin;
    let drag = null;
    image.draggable = false;

    function showPosition(next) {
      position = next;
      // Translate in frame coordinates without changing the image's existing zoom or rotation.
      image.style.translate = (next.x - origin.x) + '% ' + (next.y - origin.y) + '%';
    }

    function offset(value) {
      return Math.max(-${comparisonOffsetLimit}, Math.min(${comparisonOffsetLimit}, Math.round(value)));
    }

    layer.addEventListener('pointerdown', function (event) {
      if (drag || event.button !== 0) return;
      const { width, height } = layer.getBoundingClientRect();
      if (!width || !height) return;
      event.preventDefault();
      layer.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY, width, height, start: position };
      layer.setAttribute('data-dragging', '');
    });

    function move(event) {
      showPosition({
        x: offset(drag.start.x + (event.clientX - drag.clientX) / drag.width * 100),
        y: offset(drag.start.y + (event.clientY - drag.clientY) / drag.height * 100),
      });
    }

    layer.addEventListener('pointermove', function (event) {
      if (drag?.id === event.pointerId) move(event);
    });
    layer.addEventListener('pointerup', function (event) {
      if (drag?.id !== event.pointerId) return;
      move(event);
      const changed = position.x !== drag.start.x || position.y !== drag.start.y;
      drag = null;
      layer.removeAttribute('data-dragging');
      if (changed) window.parent.postMessage({ type: '${alignmentPositionMessage}', value: position }, '*');
    });

    function cancel(event) {
      if (drag?.id !== event.pointerId) return;
      showPosition(drag.start);
      drag = null;
      layer.removeAttribute('data-dragging');
    }
    layer.addEventListener('pointercancel', cancel);
    layer.addEventListener('lostpointercapture', cancel);
  })();
</script>`;

export function renderBeforeAfterPreview(embed: string, alignmentPosition?: ComparisonImagePosition): string {
  if (!embed) return '';
  const extraStyles = alignmentPosition ? alignmentStyles : '';
  const bodyAttributes = alignmentPosition
    ? ` class="dwh-alignment-preview" data-after-x="${alignmentPosition.x}" data-after-y="${alignmentPosition.y}"` : '';
  const extraScript = alignmentPosition ? alignmentScript : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${extraStyles}</head>
<body${bodyAttributes} style="margin:0">${embed}${extraScript}</body></html>`;
}
