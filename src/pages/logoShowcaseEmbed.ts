import { tickerLink } from './logoTickerEmbed';

export interface ShowcaseLogo {
  id: number;
  name: string;
  image?: string;
  link: string;
  caption: string;
  height?: number;
}

export type ShowcaseDevice = 'desktop' | 'tablet' | 'mobile';
export const showcaseDevices: { id: ShowcaseDevice; label: string }[] = [
  { id: 'desktop', label: 'Desktop' }, { id: 'tablet', label: 'Tablet' }, { id: 'mobile', label: 'Mobile' },
];

export interface ShowcaseSettings {
  layout: 'grid' | 'carousel' | 'ticker';
  breakpoint: Record<ShowcaseDevice, { size: number; gap: number }>;
  width: number;
  title: string;
  description: string;
  ctaLabel: string;
  ctaLink: string;
  caption: 'below' | 'hover' | 'hidden';
  newTab: boolean;
  background: string;
  ink: string;
  accent: string;
  buttonText: string;
  grayscale: boolean;
  outline: boolean;
  radius: number;
  arrows: boolean;
  dots: boolean;
  swipe: boolean;
  autoplay: boolean;
  delay: number;
  transition: number;
  pauseOnHover: boolean;
  speed: number;
  direction: 'left' | 'right';
}

export const defaultShowcase: ShowcaseSettings = {
  layout: 'grid',
  breakpoint: { desktop: { size: 62, gap: 18 }, tablet: { size: 52, gap: 14 }, mobile: { size: 42, gap: 10 } },
  width: 0,
  title: 'Our partners',
  description: '',
  ctaLabel: '',
  ctaLink: '',
  caption: 'below',
  newTab: false,
  background: '#f0f5fb',
  ink: '#16294a',
  accent: '#214c86',
  buttonText: '#ffffff',
  grayscale: false,
  outline: false,
  radius: 12,
  arrows: true,
  dots: true,
  swipe: true,
  autoplay: false,
  delay: 4,
  transition: 360,
  pauseOnHover: true,
  speed: 42,
  direction: 'left',
};

const imageData = /^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[a-z0-9+/=]+$/i;
export const showcaseFileTypes = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml';
export const showcaseFileLimit = 1024 * 1024;

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function clamp(value: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

function color(value: string, fallback: string) {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

export function showcaseLink(value: string) {
  const link = value.trim();
  if (Array.from(link).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '';
  if (/^mailto:[^@\s?]+@[^@\s?]+(?:\?[^\s]*)?$/i.test(link)) return link;
  if (/^tel:\+?[0-9 ().-]*[0-9][0-9 ().-]*$/i.test(link)) return link;
  return tickerLink(link);
}

const styles = `
.dwh-showcase { container: dwh-showcase / inline-size; box-sizing:border-box; width:100%; max-width:var(--max); margin-inline:auto; direction:ltr; background:var(--bg); color:var(--ink); border-radius:var(--radius); font:1rem/1.45 system-ui,sans-serif; text-align:center; }
.dwh-showcase *, .dwh-showcase *::before, .dwh-showcase *::after { box-sizing:border-box; }
.dwh-showcase :is(a,button,[tabindex]):focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
.dwh-showcase [hidden] { display:none !important; }
.dwh-showcase-body { --size:var(--desktop-size); --gap:var(--desktop-gap); padding:clamp(12px,4cqi,32px); }
@container dwh-showcase (max-width: 820px) {
  .dwh-showcase:not([data-device]) .dwh-showcase-body { --size:var(--tablet-size); --gap:var(--tablet-gap); }
}
@container dwh-showcase (max-width: 480px) {
  .dwh-showcase:not([data-device]) .dwh-showcase-body { --size:var(--mobile-size); --gap:var(--mobile-gap); }
}
.dwh-showcase[data-device="tablet"] .dwh-showcase-body { --size:var(--tablet-size); --gap:var(--tablet-gap); }
.dwh-showcase[data-device="mobile"] .dwh-showcase-body { --size:var(--mobile-size); --gap:var(--mobile-gap); }
.dwh-showcase-header { margin:0 0 18px; }
.dwh-showcase-header h2 { margin:0; color:inherit; font:700 clamp(1.3rem,5cqi,2rem)/1.2 system-ui,sans-serif; overflow-wrap:anywhere; }
.dwh-showcase-header p { margin:8px 0 0; white-space:pre-line; overflow-wrap:anywhere; }
.dwh-showcase-list { display:flex; align-items:stretch; gap:var(--gap); margin:0; padding:0; list-style:none; }
.dwh-showcase[data-layout="grid"] .dwh-showcase-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(var(--size) * 1.7)),1fr)); }
.dwh-showcase-item { display:flex; min-width:0; margin:0; padding:0; }
.dwh-showcase-tile { position:relative; display:grid; grid-template-rows:1fr auto; align-items:center; justify-items:center; gap:4px; width:100%; padding:8px; color:inherit; text-decoration:none; overflow-wrap:anywhere; }
.dwh-showcase-tile img { display:block; width:100%; height:var(--item-size,var(--size)); object-fit:contain; filter:var(--filter); }
.dwh-showcase-word { display:grid; place-items:center; min-height:var(--item-size,var(--size)); width:100%; color:inherit; font-size:clamp(.75rem,calc(var(--size) / 3),1.45rem); font-weight:760; letter-spacing:-.035em; }
.dwh-showcase-caption { color:inherit; font-size:.8rem; }
.dwh-showcase[data-caption="hover"] .dwh-showcase-caption { position:absolute; z-index:1; bottom:0; left:0; width:100%; max-height:100%; overflow:hidden; padding:4px; border-radius:4px; background:var(--ink); color:var(--bg); opacity:0; pointer-events:none; }
.dwh-showcase[data-caption="hover"] .dwh-showcase-tile:is(:hover,:focus) .dwh-showcase-caption { opacity:1; }
.dwh-showcase-viewport { overflow-x:auto; padding-block:4px; }
.dwh-showcase[data-layout="carousel"] .dwh-showcase-viewport { scroll-snap-type:x mandatory; scrollbar-width:thin; }
.dwh-showcase[data-layout="carousel"] .dwh-showcase-item { flex:0 0 min(100%,calc(var(--size) * 1.7)); scroll-snap-align:start; }
.dwh-showcase[data-swipe="false"] .dwh-showcase-viewport { touch-action:pan-y pinch-zoom; }
.dwh-showcase[data-layout="carousel"] .dwh-showcase-list { width:100%; }
.dwh-showcase-track { display:flex; width:max-content; margin-inline:auto; }
.dwh-showcase-track .dwh-showcase-list { flex:none; }
.dwh-showcase-track .dwh-showcase-item { width:calc(var(--size) * 1.7); }
.dwh-showcase:not([data-moving]) [data-clone] { display:none; }
.dwh-showcase[data-moving] .dwh-showcase-viewport { overflow:hidden; }
.dwh-showcase[data-moving] .dwh-showcase-list { padding-inline-end:var(--gap); }
.dwh-showcase[data-moving] .dwh-showcase-track { margin-inline:0; animation:dwh-showcase-scroll var(--duration) linear infinite var(--direction); }
.dwh-showcase[data-paused] .dwh-showcase-track { animation-play-state:paused; }
.dwh-showcase[data-moving] .dwh-showcase-viewport:is(:focus-visible,:has(a:focus-visible),:has([tabindex]:focus-visible)) { overflow-x:auto; }
.dwh-showcase .dwh-showcase-viewport:is(:focus-visible,:has(a:focus-visible),:has([tabindex]:focus-visible)) .dwh-showcase-track { animation:none; }
.dwh-showcase .dwh-showcase-viewport:is(:focus-visible,:has(a:focus-visible),:has([tabindex]:focus-visible)) [data-clone] { display:none; }
@media (hover:hover) {
  .dwh-showcase[data-hover] .dwh-showcase-viewport:hover .dwh-showcase-track { animation-play-state:paused; }
}
@keyframes dwh-showcase-scroll { to { transform:translateX(calc(-1 * var(--distance))); } }
@media (prefers-reduced-motion:reduce) {
  .dwh-showcase[data-moving] .dwh-showcase-track { animation:none; }
  .dwh-showcase[data-moving] .dwh-showcase-viewport { overflow-x:auto; }
  .dwh-showcase[data-moving] [data-clone] { display:none; }
}
.dwh-showcase-controls { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:6px; margin-top:12px; }
.dwh-showcase-controls:not(:has(button:not([hidden]), .dwh-showcase-dots:not([hidden]))) { display:none; }
.dwh-showcase-controls button, .dwh-showcase-cta { appearance:none; display:inline-flex; align-items:center; justify-content:center; min-height:36px; padding:5px 12px; border:1px solid var(--accent); border-radius:var(--radius); background:transparent; color:var(--accent); font:650 .85rem/1.3 system-ui,sans-serif; text-decoration:none; cursor:pointer; }
.dwh-showcase-controls button[aria-disabled="true"] { opacity:.45; cursor:default; }
.dwh-showcase-dots { display:flex; flex-wrap:wrap; justify-content:center; gap:2px; }
.dwh-showcase-dots button { border:0; border-radius:999px; min-width:28px; padding:0; }
.dwh-showcase-dots button::before { content:""; width:8px; height:8px; border:1px solid currentColor; border-radius:50%; }
.dwh-showcase-dots button[aria-current="true"]::before { background:currentColor; }
.dwh-showcase-cta { margin-top:16px; background:var(--accent); color:var(--button-text); overflow-wrap:anywhere; }
.dwh-showcase-cta[data-outline] { background:transparent; color:var(--accent); }
.dwh-showcase-cta:focus-visible { outline-offset:3px; }
`;

const tickerScript = `
  const track = root.querySelector('.dwh-showcase-track');
  function sync() {
    const moving = list.children.length > 1 && !motion.matches && viewport.clientWidth > 0;
    root.toggleAttribute('data-moving', moving);
    pause.hidden = !moving;
    if (!moving) {
      while (track.children.length > 1) track.lastElementChild.remove();
      return;
    }
    const distance = list.getBoundingClientRect().width;
    if (!distance) return;
    root.style.setProperty('--distance', distance + 'px');
    root.style.setProperty('--duration', distance / Number(root.dataset.speed) + 's');
    const groups = Math.ceil(viewport.clientWidth / distance) + 1;
    while (track.children.length > groups) track.lastElementChild.remove();
    while (track.children.length < groups) {
      const copy = list.cloneNode(true);
      copy.setAttribute('data-clone', '');
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a,[tabindex]').forEach((node) => { node.tabIndex = -1; });
      track.append(copy);
    }
  }
  pause.addEventListener('click', () => setPaused(root.toggleAttribute('data-paused')));
  viewport.addEventListener('focusout', (event) => {
    if (!viewport.contains(event.relatedTarget)) viewport.scrollLeft = 0;
  });
  watch(sync);
`;

const carouselScript = `
  const previous = root.querySelector('[data-previous]');
  const next = root.querySelector('[data-next]');
  const dots = root.querySelector('.dwh-showcase-dots');
  const items = Array.from(list.children);
  let pages = [0];
  let frame = 0;
  let animation = 0;
  let goal = null;
  let hovered = false;
  const autoplay = Number(root.dataset.autoplay);

  function nearest() {
    const left = goal === null ? viewport.scrollLeft : goal;
    return pages.reduce((best, offset, i) =>
      Math.abs(offset - left) < Math.abs(pages[best] - left) ? i : best, 0);
  }

  function update() {
    const active = nearest();
    previous.setAttribute('aria-disabled', String(active === 0));
    next.setAttribute('aria-disabled', String(active === pages.length - 1));
    Array.from(dots.children).forEach((dot, i) => { dot.setAttribute('aria-current', String(i === active)); });
  }

  function sync() {
    const max = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const start = items[0].getBoundingClientRect().left;
    const offsets = items.map((item) => item.getBoundingClientRect().left - start);
    const itemWidth = items[0].getBoundingClientRect().width;
    const firstPartial = offsets.findIndex((offset) => offset + itemWidth > viewport.clientWidth + 1);
    const visible = firstPartial < 0 ? items.length : Math.max(1, firstPartial);
    const pagesNext = [0];
    if (max > 1) {
      for (let index = visible; index < offsets.length && offsets[index] < max - 1; index += visible) {
        pagesNext.push(offsets[index]);
      }
      pagesNext.push(max);
    }
    if (root.hasAttribute('data-dots')) {
      dots.hidden = pagesNext.length < 2;
      while (dots.children.length > pagesNext.length) dots.lastElementChild.remove();
      while (dots.children.length < pagesNext.length) {
        const index = dots.children.length;
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', 'Go to logo page ' + (index + 1));
        button.addEventListener('click', () => go(index));
        dots.append(button);
      }
    }
    if (goal !== null && pagesNext.some((offset, index) => offset !== pages[index])) stopAnimation();
    pages = pagesNext;
    previous.hidden = next.hidden = pages.length < 2 || !root.hasAttribute('data-arrows');
    pause.hidden = pages.length < 2 || !autoplay || motion.matches;
    update();
  }

  function stopAnimation() {
    cancelAnimationFrame(animation);
    goal = null;
    viewport.style.removeProperty('scroll-snap-type');
    update();
  }

  function go(index) {
    if (index < 0 || index >= pages.length) return;
    stopAnimation();
    const left = viewport.scrollLeft;
    const destination = pages[index];
    const duration = motion.matches ? 0 : Number(root.dataset.transition);
    if (!duration) {
      viewport.scrollLeft = destination;
      update();
      return;
    }
    goal = destination;
    viewport.style.scrollSnapType = 'none';
    update();
    let start;
    function move(now) {
      if (start === undefined) start = now;
      const progress = Math.min(1, (now - start) / duration);
      viewport.scrollLeft = left + (destination - left) * (1 - (1 - progress) ** 3);
      if (progress < 1) animation = requestAnimationFrame(move);
      else stopAnimation();
    }
    animation = requestAnimationFrame(move);
  }

  previous.addEventListener('click', () => go(nearest() - 1));
  next.addEventListener('click', () => go(nearest() + 1));
  viewport.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = { ArrowLeft: nearest() - 1, ArrowRight: nearest() + 1, Home: 0, End: pages.length - 1 };
    go(index[event.key]);
  });
  viewport.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; update(); });
  }, { passive:true });
  viewport.addEventListener('pointerdown', stopAnimation, { passive:true });
  viewport.addEventListener('wheel', stopAnimation, { passive:true });
  viewport.addEventListener('mouseenter', () => { hovered = true; });
  viewport.addEventListener('mouseleave', () => { hovered = false; });
  pause.addEventListener('click', () => setPaused(root.toggleAttribute('data-paused')));
  if (autoplay) {
    const interval = setInterval(() => {
      if (!root.isConnected) { clearInterval(interval); return; }
      if (document.hidden || pages.length < 2 || motion.matches || root.hasAttribute('data-paused')
          || (hovered && root.hasAttribute('data-hover')) || viewport.contains(document.activeElement)) return;
      go((nearest() + 1) % pages.length);
    }, autoplay);
  }
  watch(sync);
`;

function renderLogo(logo: ShowcaseLogo, settings: ShowcaseSettings) {
  const name = escapeHtml(logo.name.trim() || 'Logo');
  const caption = settings.caption === 'hidden' ? '' : escapeHtml(logo.caption.trim());
  const content = logo.image && imageData.test(logo.image)
    ? `<img src="${logo.image}" alt="${name}" decoding="async">`
    : `<span class="dwh-showcase-word">${name}</span>`;
  const inner = content + (caption ? `<span class="dwh-showcase-caption">${caption}</span>` : '');
  const link = showcaseLink(logo.link);
  const tile = link
    ? `<a class="dwh-showcase-tile" href="${escapeHtml(link)}"${linkTarget(link, settings.newTab)}>${inner}</a>`
    : `<span class="dwh-showcase-tile"${caption && settings.caption === 'hover' ? ' tabindex="0"' : ''}>${inner}</span>`;
  return `<li class="dwh-showcase-item"${logo.height ? ` style="--item-size:${clamp(logo.height, 24, 120)}px"` : ''}>${tile}</li>`;
}

function linkTarget(link: string, newTab: boolean) {
  return newTab && !/^(mailto|tel):/i.test(link) ? ' target="_blank" rel="noopener noreferrer"' : '';
}

export function logoShowcaseEmbed(logos: ShowcaseLogo[], settings: ShowcaseSettings, device?: ShowcaseDevice) {
  if (!logos.length) return '';
  const { layout } = settings;
  const carousel = layout === 'carousel';
  const ticker = layout === 'ticker';
  const width = settings.width ? clamp(settings.width, 240, 1600) + 'px' : 'none';
  const variables = showcaseDevices.map(({ id }) => {
    const { size, gap } = settings.breakpoint[id];
    return `--${id}-size:${clamp(size, 24, 120)}px;--${id}-gap:${clamp(gap, 0, 64)}px`;
  }).concat([
    '--max:' + width,
    '--bg:' + color(settings.background, '#f0f5fb'),
    '--ink:' + color(settings.ink, '#16294a'),
    '--accent:' + color(settings.accent, '#214c86'),
    '--button-text:' + color(settings.buttonText, '#ffffff'),
    '--radius:' + clamp(settings.radius, 0, 40) + 'px',
    '--direction:' + (settings.direction === 'right' ? 'reverse' : 'normal'),
    '--filter:' + (settings.grayscale ? 'grayscale(1)' : 'none'),
  ]).join(';');
  const list = `<ul class="dwh-showcase-list" role="list">${logos.map((logo) => renderLogo(logo, settings)).join('')}</ul>`;
  const title = escapeHtml(settings.title.trim());
  const description = escapeHtml(settings.description.trim());
  const header = title || description
    ? `<header class="dwh-showcase-header">${title ? `<h2>${title}</h2>` : ''}${description ? `<p>${description}</p>` : ''}</header>`
    : '';
  const ctaLink = showcaseLink(settings.ctaLink);
  const cta = settings.ctaLabel.trim() && ctaLink
    ? `<a class="dwh-showcase-cta"${settings.outline ? ' data-outline' : ''} href="${escapeHtml(ctaLink)}"${linkTarget(ctaLink, settings.newTab)}>${escapeHtml(settings.ctaLabel.trim())}</a>`
    : '';
  const controls = carousel
    ? '<button type="button" data-previous hidden aria-label="Previous logo page">←</button><div class="dwh-showcase-dots" hidden></div><button type="button" data-next hidden aria-label="Next logo page">→</button>'
    : '';
  const motionAttributes = carousel
    ? ` data-swipe="${settings.swipe}" data-transition="${clamp(settings.transition, 0, 1200)}" data-autoplay="${settings.autoplay ? clamp(settings.delay, 2, 12) * 1000 : 0}"${settings.arrows ? ' data-arrows' : ''}${settings.dots ? ' data-dots' : ''}`
    : ticker ? ` data-speed="${clamp(settings.speed, 12, 120)}"` : '';
  const pauseLabel = carousel ? 'autoplay' : 'scrolling';
  return `<!-- Dev Widget Hub Logo Showcase -->
<style>${styles}</style>
<section class="dwh-showcase" aria-label="${title || 'Logo showcase'}" data-layout="${layout}"
  data-caption="${settings.caption}"${device ? ` data-device="${device}"` : ''}${motionAttributes}${settings.pauseOnHover ? ' data-hover' : ''} style="${variables}">
  <div class="dwh-showcase-body">
    ${header}
    ${carousel || ticker ? `<div class="dwh-showcase-viewport" role="group" aria-label="Logos" tabindex="0">${ticker ? `<div class="dwh-showcase-track">${list}</div>` : list}</div>
    <div class="dwh-showcase-controls">${controls}<button type="button" data-pause hidden>Pause ${pauseLabel}</button></div>` : list}
    ${cta}
  </div>
</section>${carousel || ticker || device ? `
<script>
(function () {
  const root = document.currentScript.previousElementSibling;
  if (root.hasAttribute('data-device')) {
    root.addEventListener('click', (event) => { if (event.target.closest('a')) event.preventDefault(); });
  }
  ${carousel || ticker ? `const viewport = root.querySelector('.dwh-showcase-viewport');
  const list = root.querySelector('.dwh-showcase-list');
  const pause = root.querySelector('[data-pause]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function setPaused(paused) {
    pause.textContent = (paused ? 'Resume' : 'Pause') + ' ${pauseLabel}';
  }
  function watch(sync) {
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(sync);
      observer.observe(viewport);
      observer.observe(list);
    } else window.addEventListener('resize', sync);
    motion.addEventListener?.('change', sync);
    sync();
  }
  ${carousel ? carouselScript : tickerScript}` : ''}
})();
</script>` : ''}`;
}
