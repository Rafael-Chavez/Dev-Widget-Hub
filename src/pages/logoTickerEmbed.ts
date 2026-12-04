export interface Logo {
  id: string;
  type: 'image' | 'text';
  url?: string;
  alt?: string;
  text?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: string;
  link?: string;
}

export interface LogoTickerSettings {
  layout: 'ticker' | 'grid';
  gridColumnsDesktop: GridColumnOption;
  gridColumnsMobile: GridColumnOption;
  speed: number;
  scrollDirection: 'left' | 'right';
  pauseOnHover: boolean;
  logoSize: number;
  spacing: number;
  logoSizeMobile: number;
  spacingMobile: number;
  bgColor: string;
  bgType: 'solid' | 'gradient';
  gradientColor1: string;
  gradientColor2: string;
  gradientDirection: number;
  cornerStyle: string;
  cornerRadius: number;
  logoColorScheme: 'original' | 'grayscale';
  openInNewTab: boolean;
}

type GridDevice = 'desktop' | 'mobile';
type GridColumnOption = 'auto' | number;

export const gridColumnOptions: Record<GridDevice, readonly GridColumnOption[]> = {
  desktop: ['auto', 1, 2, 3, 4, 5, 6],
  mobile: ['auto', 1, 2, 3, 4],
};

export function isGridColumnOption(value: unknown, device: GridDevice): value is GridColumnOption {
  return gridColumnOptions[device].some((option) => option === value);
}

export function tickerLink(value = ''): string {
  const link = value.trim();
  if (!link || Array.from(link).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '';
  try {
    const url = new URL(link, 'https://example.com');
    return url.protocol === 'http:' || url.protocol === 'https:' ? link : '';
  } catch {
    return '';
  }
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function color(value: string | undefined, fallback: string): string {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function clamp(value: number | undefined, min: number, max: number, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

const sharedStyles = `
.dwh-logo-ticker {
  --dwh-height: var(--dwh-desktop-height); --dwh-gap: var(--dwh-desktop-gap);
  --dwh-grid-columns: var(--dwh-desktop-columns); --dwh-column-gap: var(--dwh-desktop-column-gap);
  box-sizing: border-box; width: 100%; border-radius: var(--dwh-radius);
  background: var(--dwh-background); overflow: hidden; direction: ltr;
}
.dwh-logo-ticker[data-preview-device="mobile"] {
  --dwh-height: var(--dwh-mobile-height); --dwh-gap: var(--dwh-mobile-gap);
  --dwh-grid-columns: var(--dwh-mobile-columns); --dwh-column-gap: var(--dwh-mobile-column-gap);
}
@media (max-width: 768px) {
  .dwh-logo-ticker:not([data-preview-device="desktop"]) {
    --dwh-height: var(--dwh-mobile-height); --dwh-gap: var(--dwh-mobile-gap);
    --dwh-grid-columns: var(--dwh-mobile-columns); --dwh-column-gap: var(--dwh-mobile-column-gap);
  }
}
.dwh-logo-ticker .dwh-ticker-list {
  gap: var(--dwh-gap); list-style: none; margin: 0; padding: 0;
}
.dwh-logo-ticker .dwh-ticker-item {
  display: flex; align-items: center; min-height: var(--dwh-height); margin: 0; padding: 0;
}
.dwh-logo-ticker .dwh-ticker-item img {
  display: block; height: var(--dwh-height); width: auto; max-width: none;
  object-fit: contain; filter: var(--dwh-filter);
}
.dwh-logo-ticker .dwh-ticker-item a { display: block; text-decoration: none; }
.dwh-logo-ticker .dwh-ticker-item a:focus-visible {
  outline: 2px solid #2563eb; outline-offset: -2px;
}
`;

const gridStyles = `
.dwh-logo-ticker[data-layout="grid"] .dwh-ticker-list {
  display: grid; box-sizing: border-box; width: 100%;
  grid-template-columns: var(--dwh-grid-columns, repeat(auto-fit, minmax(min(100%, 9rem), 1fr)));
  column-gap: var(--dwh-column-gap, var(--dwh-gap));
  padding: clamp(12px, var(--dwh-gap), 32px);
}
.dwh-logo-ticker[data-layout="grid"] .dwh-ticker-item { min-width: 0; justify-content: center; text-align: center; }
.dwh-logo-ticker[data-layout="grid"] .dwh-ticker-item a,
.dwh-logo-ticker[data-layout="grid"] .dwh-ticker-item img { max-width: 100%; }
.dwh-logo-ticker[data-layout="grid"] .dwh-ticker-item span { white-space: pre-wrap; overflow-wrap: anywhere; }
`;

const tickerStyles = `
.dwh-logo-ticker { --dwh-animation-direction: normal; }
.dwh-logo-ticker[data-scroll-direction="right"] { --dwh-animation-direction: reverse; }
.dwh-logo-ticker .dwh-ticker-window { overflow-x: auto; padding-block: 40px; }
.dwh-logo-ticker .dwh-ticker-track { display: flex; width: max-content; margin-inline: auto; }
.dwh-logo-ticker .dwh-ticker-list { display: flex; align-items: center; flex: none; width: max-content; }
.dwh-logo-ticker .dwh-ticker-item { flex: none; }
.dwh-logo-ticker .dwh-ticker-item span { white-space: pre; }
.dwh-logo-ticker .dwh-ticker-motion {
  display: block; margin: 0 12px 12px auto; padding: 4px 8px;
  border: 1px solid #94a3b8; border-radius: 5px; background: #fff; color: #0f172a;
  font: 600 12px/1.4 system-ui, sans-serif; cursor: pointer;
}
.dwh-logo-ticker .dwh-ticker-motion[hidden],
.dwh-logo-ticker:not([data-moving]) [data-ticker-clone] { display: none; }
.dwh-logo-ticker[data-moving] .dwh-ticker-window { overflow: hidden; }
.dwh-logo-ticker[data-moving] .dwh-ticker-list { padding-inline-end: var(--dwh-gap); }
.dwh-logo-ticker[data-moving] .dwh-ticker-track {
  margin-inline: 0; animation: dwh-logo-ticker-loop var(--dwh-duration) linear infinite;
  animation-direction: var(--dwh-animation-direction);
}
.dwh-logo-ticker[data-paused] .dwh-ticker-track { animation-play-state: paused; }
@media (hover: hover) {
  .dwh-logo-ticker[data-pause-on-hover="true"] .dwh-ticker-window:hover .dwh-ticker-track {
    animation-play-state: paused;
  }
}
.dwh-logo-ticker[data-moving] .dwh-ticker-window:is(:focus-visible, :has(a:focus-visible)) { overflow-x: auto; }
.dwh-logo-ticker .dwh-ticker-window:is(:focus-visible, :has(a:focus-visible)) .dwh-ticker-track { animation: none; }
.dwh-logo-ticker .dwh-ticker-window:is(:focus-visible, :has(a:focus-visible)) [data-ticker-clone] { display: none; }
@keyframes dwh-logo-ticker-loop {
  to { transform: translateX(calc(-1 * var(--dwh-distance))); }
}
@media (prefers-reduced-motion: reduce) {
  .dwh-logo-ticker[data-moving] .dwh-ticker-track { animation: none; }
}
`;

const preventPreviewLinks = `
    ticker.addEventListener('click', (event) => {
      if (event.target.closest('a')) event.preventDefault();
    });
`;

function fixedGridStyles(device: GridDevice, value: GridColumnOption): string {
  if (!isGridColumnOption(value, device) || value === 'auto') return '';
  // Keep wide spacing from using up the width of fixed columns in narrow embeds.
  return `;--dwh-${device}-columns:repeat(${value},minmax(0,1fr));--dwh-${device}-column-gap:min(var(--dwh-gap),8%)`;
}

const tickerScript = `
(function () {
  const ticker = document.currentScript.previousElementSibling;
  const viewport = ticker.querySelector('.dwh-ticker-window');
  const track = ticker.querySelector('.dwh-ticker-track');
  const source = track.firstElementChild;
  const pause = ticker.querySelector('.dwh-ticker-motion');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (ticker.hasAttribute('data-preview-device')) {${preventPreviewLinks}  }

  function sync() {
    const moving = source.children.length > 1 && !reduced.matches && viewport.clientWidth > 0;
    ticker.toggleAttribute('data-moving', moving);
    pause.hidden = !moving;
    const distance = source.getBoundingClientRect().width;
    if (moving && distance > 0) ticker.style.setProperty('--dwh-distance', distance + 'px');
    const groups = moving && distance > 0 ? Math.ceil(viewport.clientWidth / distance) + 1 : 1;
    while (track.children.length > groups) track.lastElementChild.remove();
    while (track.children.length < groups) {
      const copy = source.cloneNode(true);
      copy.setAttribute('data-ticker-clone', '');
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a').forEach((link) => { link.tabIndex = -1; });
      track.append(copy);
    }
  }

  pause.addEventListener('click', () => {
    const paused = ticker.toggleAttribute('data-paused');
    pause.textContent = paused ? 'Resume scrolling' : 'Pause scrolling';
  });
  viewport.addEventListener('focusout', (event) => {
    if (!viewport.contains(event.relatedTarget)) viewport.scrollLeft = 0;
  });
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(sync);
    observer.observe(viewport);
    observer.observe(source);
  } else {
    window.addEventListener('resize', sync);
    source.querySelectorAll('img').forEach((image) => image.addEventListener('load', sync));
  }
  reduced.addEventListener?.('change', sync);
  sync();
})();
`;

function renderItem(logo: Logo, newTab: boolean): string {
  let content: string;
  if (logo.type === 'image') {
    if (!logo.url || !/^data:image\/[a-z0-9.+-]+(?:;[^,]*)?,/i.test(logo.url)) return '';
    content = `<img src="${escapeHtml(logo.url)}" alt="${escapeHtml(logo.alt?.trim() || 'Logo')}">`;
  } else {
    if (!logo.text?.trim()) return '';
    const size = clamp(logo.fontSize, 12, 72, 24);
    const weight = logo.fontWeight === 'normal' || logo.fontWeight === '900' ? logo.fontWeight : 'bold';
    content = `<span style="font:${weight} ${size}px/1.4 system-ui,sans-serif;color:${color(logo.textColor, '#000000')}">${escapeHtml(logo.text)}</span>`;
  }

  const link = tickerLink(logo.link);
  const target = newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<li class="dwh-ticker-item">${link ? `<a href="${escapeHtml(link)}"${target}>${content}</a>` : content}</li>`;
}

export function renderLogoTicker(
  logos: Logo[],
  settings: LogoTickerSettings,
  previewDevice?: 'desktop' | 'mobile',
): string {
  const items = logos.map((logo) => renderItem(logo, settings.openInNewTab)).filter(Boolean);
  if (!items.length) return '';
  const solid = color(settings.bgColor, '#ffffff');
  const background = settings.bgType === 'gradient'
    ? `linear-gradient(${clamp(settings.gradientDirection, 0, 360, 90)}deg, ${color(settings.gradientColor1, solid)}, ${color(settings.gradientColor2, solid)})`
    : solid;
  const radius = settings.cornerStyle === 'custom' ? settings.cornerRadius : Number(settings.cornerStyle);
  const isGrid = settings.layout === 'grid';
  const style = [
    `--dwh-desktop-height:${clamp(settings.logoSize, 20, 200, 60)}px`,
    `--dwh-mobile-height:${clamp(settings.logoSizeMobile, 20, 150, 40)}px`,
    `--dwh-desktop-gap:${clamp(settings.spacing, 10, 200, 60)}px`,
    `--dwh-mobile-gap:${clamp(settings.spacingMobile, 10, 150, 40)}px`,
    `--dwh-radius:${clamp(radius, 0, 100, 0)}px`,
    `--dwh-filter:${settings.logoColorScheme === 'grayscale' ? 'grayscale(100%)' : 'none'}`,
    `--dwh-background:${background}`,
  ].join(';');
  const device = previewDevice ? ` data-preview-device="${previewDevice}"` : '';
  const list = `<ul class="dwh-ticker-list">${items.join('')}</ul>`;

  if (isGrid) {
    const gridStyle = style + fixedGridStyles('desktop', settings.gridColumnsDesktop) +
      fixedGridStyles('mobile', settings.gridColumnsMobile);
    const previewScript = previewDevice
      ? `\n<script>(function () { const ticker = document.currentScript.previousElementSibling;${preventPreviewLinks}})();</script>`
      : '';
    return `<!-- Dev Widget Hub Logo Grid -->
<style>${sharedStyles}${gridStyles}</style>
<section class="dwh-logo-ticker" aria-label="Logo grid" data-layout="grid" style="${gridStyle}"${device}>
  ${list}
</section>${previewScript}`;
  }

  return `<!-- Dev Widget Hub Logo Ticker -->
<style>${sharedStyles}${tickerStyles}</style>
<section class="dwh-logo-ticker" aria-label="Logo ticker" data-layout="ticker"
  style="${style};--dwh-duration:${clamp(settings.speed, 5, 60, 20)}s"
  data-scroll-direction="${settings.scrollDirection === 'right' ? 'right' : 'left'}"
  data-pause-on-hover="${settings.pauseOnHover !== false}"${device}>
  <div class="dwh-ticker-window" role="group" aria-label="Logo list" tabindex="0">
    <div class="dwh-ticker-track">
      ${list}
    </div>
  </div>
  <button type="button" class="dwh-ticker-motion" hidden>Pause scrolling</button>
</section>
<script>${tickerScript}</script>`;
}
