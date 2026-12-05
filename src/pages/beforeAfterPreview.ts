export const alignmentOpacityMessage = 'dwh-after-image-opacity';
export const defaultAlignmentOpacity = 50;

const alignmentStyles = `<style>
  .dwh-alignment-preview .dwh-image-comparison[data-orientation] .dwh-comparison-image { clip-path: none; }
  .dwh-alignment-preview .dwh-comparison-after { opacity: var(--dwh-after-opacity, ${defaultAlignmentOpacity / 100}); }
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
</script>`;

export function renderBeforeAfterPreview(embed: string, alignmentMode: boolean): string {
  if (!embed) return '';
  const extraStyles = alignmentMode ? alignmentStyles : '';
  const bodyClass = alignmentMode ? ' class="dwh-alignment-preview"' : '';
  const extraScript = alignmentMode ? alignmentScript : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${extraStyles}</head>
<body${bodyClass} style="margin:0">${embed}${extraScript}</body></html>`;
}
