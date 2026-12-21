export interface SaleNotice {
  id: string;
  product: string;
  purchasedAt: string;
  url?: string;
  image?: string;
}

export type SaleStyle = 'studio' | 'ink' | 'paper';

export interface SalesSettings {
  style: SaleStyle;
  position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  delay: number;
  duration: number;
  gap: number;
  source: 'manual' | 'feed' | 'deconetwork';
  feedUrl: string;
}

export function publicHttpsUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

const palettes = {
  studio: ['#f0fdfa', '#134e4a', '#0f766e', '#ccfbf1', '18px'],
  ink: ['#17213b', '#f8fafc', '#a5b4fc', '#293657', '12px'],
  paper: ['#fffbeb', '#422006', '#92400e', '#fef3c7', '6px'],
};

const styles = `
<style>
.dwh-sales { position:fixed; z-index:1000; box-sizing:border-box; width:min(22rem,calc(100% - 2rem)); font:400 .875rem/1.45 system-ui,sans-serif; }
.dwh-sales[data-position^="top"] { top:calc(1rem + env(safe-area-inset-top, 0px)); }
.dwh-sales[data-position^="bottom"] { bottom:calc(1rem + env(safe-area-inset-bottom, 0px)); }
.dwh-sales[data-position$="left"] { left:calc(1rem + env(safe-area-inset-left, 0px)); }
.dwh-sales[data-position$="right"] { right:calc(1rem + env(safe-area-inset-right, 0px)); }
.dwh-sales .dwh-sales-card { position:relative; display:grid; grid-template-columns:44px minmax(0,1fr); gap:11px; align-items:center; box-sizing:border-box; padding:13px 48px 13px 13px; border:1px solid var(--dwh-sale-accent); border-radius:var(--dwh-sale-radius); background:var(--dwh-sale-bg); color:var(--dwh-sale-ink); box-shadow:0 12px 30px #0f172a26; animation:dwh-sales-enter 180ms ease-out; }
.dwh-sales .dwh-sales-card[hidden], .dwh-sales [hidden] { display:none; }
.dwh-sales .dwh-sales-image, .dwh-sales .dwh-sales-icon { width:44px; height:44px; border-radius:8px; object-fit:cover; }
.dwh-sales .dwh-sales-icon { display:grid; place-items:center; background:var(--dwh-sale-icon); color:var(--dwh-sale-accent); font-size:1.25rem; }
.dwh-sales .dwh-sales-copy { display:grid; gap:2px; overflow-wrap:anywhere; }
.dwh-sales .dwh-sales-label { color:var(--dwh-sale-accent); font-weight:700; font-size:.75rem; }
.dwh-sales .dwh-sales-link { color:inherit; text-decoration:underline; text-underline-offset:3px; }
.dwh-sales .dwh-sales-time { font-size:.75rem; }
.dwh-sales .dwh-sales-close { position:absolute; top:3px; right:3px; box-sizing:border-box; width:44px; height:44px; padding:0; border:0; background:transparent; color:inherit; border-radius:8px; cursor:pointer; font:inherit; font-size:1.25rem; }
.dwh-sales :focus-visible { outline:2px solid var(--dwh-sale-accent); outline-offset:2px; }
@keyframes dwh-sales-enter { from { opacity:0; transform:translateY(6px); } }
@media (prefers-reduced-motion:reduce) { .dwh-sales .dwh-sales-card { animation:none; } }
</style>`;

function seconds(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}

export function salesNotificationEmbed(settings: SalesSettings, entries: SaleNotice[], preview = false) {
  const feedUrl = settings.source !== 'manual' && !preview ? publicHttpsUrl(settings.feedUrl) : '';
  const sales = settings.source === 'manual' || preview
    ? entries.filter((entry) => entry.product.trim() && Number.isFinite(Date.parse(entry.purchasedAt)))
    : [];
  if (!feedUrl && !sales.length) return '';

  const [background, ink, accent, icon, radius] = palettes[settings.style];
  const config = JSON.stringify({
    sales, feedUrl, preview, decoNetwork: settings.source === 'deconetwork',
    delay: seconds(settings.delay, 0, 120),
    duration: seconds(settings.duration, 3, 60),
    gap: seconds(settings.gap, 2, 120),
  }).replace(/</g, '\\u003c');

  return `<!-- Dev Widget Hub Sales Notification -->
${styles}
<aside class="dwh-sales" aria-label="Purchase notifications" data-position="${settings.position}" style="--dwh-sale-bg:${background};--dwh-sale-ink:${ink};--dwh-sale-accent:${accent};--dwh-sale-icon:${icon};--dwh-sale-radius:${radius}">
  <div class="dwh-sales-card" hidden>
    <span class="dwh-sales-icon" aria-hidden="true">✓</span>
    <img class="dwh-sales-image" alt="" referrerpolicy="no-referrer" hidden>
    <div class="dwh-sales-copy" aria-live="polite" aria-atomic="true">
      <span class="dwh-sales-label">${preview ? 'Preview · Recent purchase' : 'Recent purchase'}</span>
      <strong class="dwh-sales-name"></strong>
      <a class="dwh-sales-link" target="_blank" rel="noopener noreferrer" hidden></a>
      <time class="dwh-sales-time"></time>
    </div>
    <button class="dwh-sales-close" type="button" aria-label="Dismiss purchase notification">×</button>
  </div>
</aside>
<script>
(function () {
  const root = document.currentScript.previousElementSibling;
  if (new URLSearchParams(window.location.search).get('dn_display_mode') === 'edit') return;
  document.body.append(root);
  const config = ${config};
  const card = root.querySelector('.dwh-sales-card');
  const icon = root.querySelector('.dwh-sales-icon');
  const image = root.querySelector('.dwh-sales-image');
  const name = root.querySelector('.dwh-sales-name');
  const link = root.querySelector('.dwh-sales-link');
  const time = root.querySelector('.dwh-sales-time');
  const close = root.querySelector('.dwh-sales-close');
  const seen = new Map();
  const maxAge = 7 * 86400000;
  let sales = [];
  let active = null;
  let waiting = 0;
  let hiding = 0;
  let previewIndex = 0;

  function safeUrl(value) {
    try {
      const url = new URL(typeof value === 'string' ? value.trim() : '');
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function setSales(items) {
    const now = Date.now();
    sales = items.slice(0, 100).filter(function (item) {
      if (!item || typeof item.id !== 'string' || !item.id.trim() || item.id.length > 128 ||
        typeof item.product !== 'string' || !item.product.trim() || typeof item.purchasedAt !== 'string') return false;
      const timestamp = Date.parse(item.purchasedAt);
      return timestamp <= now && (config.preview || now - timestamp <= maxAge);
    }).sort(function (left, right) {
      return Date.parse(right.purchasedAt) - Date.parse(left.purchasedAt);
    });
    seen.forEach(function (timestamp, id) {
      if (now - timestamp > maxAge) seen.delete(id);
    });
  }

  function hide() {
    clearTimeout(hiding);
    if (!active) return;
    if (root.contains(document.activeElement)) document.activeElement.blur();
    card.hidden = true;
    active = null;
    schedule(config.gap);
  }

  function schedule(delay) {
    if (waiting || active || !root.isConnected) return;
    waiting = setTimeout(function () {
      waiting = 0;
      if (active || document.hidden) return;
      const now = Date.now();
      const sale = config.preview ? sales[previewIndex++ % sales.length] : sales.find(function (item) {
        return !seen.has(item.id) && now - Date.parse(item.purchasedAt) <= maxAge;
      });
      if (!sale) return;
      const timestamp = Date.parse(sale.purchasedAt);
      if (!config.preview) seen.set(sale.id, timestamp);
      const product = sale.product.trim().slice(0, 120);
      const url = safeUrl(sale.url);
      const thumbnail = safeUrl(sale.image);
      name.textContent = url ? '' : product;
      name.hidden = Boolean(url);
      link.textContent = url ? product : '';
      link.hidden = !url;
      if (url) link.href = url;
      else link.removeAttribute('href');
      image.hidden = true;
      icon.hidden = false;
      if (thumbnail) image.src = thumbnail;
      else image.removeAttribute('src');
      time.dateTime = new Date(timestamp).toISOString();
      time.textContent = new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', timeZone: config.decoNetwork ? 'UTC' : undefined
      });
      active = sale;
      card.hidden = false;
      resume();
    }, delay * 1000);
  }

  function pause() { clearTimeout(hiding); }
  function resume() {
    pause();
    if (active && !document.hidden && !root.matches(':hover') && !root.contains(document.activeElement)) {
      hiding = setTimeout(hide, config.duration * 1000);
    }
  }

  image.addEventListener('load', function () {
    image.hidden = false;
    icon.hidden = true;
  });
  image.addEventListener('error', function () {
    image.hidden = true;
    icon.hidden = false;
  });
  close.addEventListener('click', hide);
  root.addEventListener('pointerenter', pause);
  root.addEventListener('pointerleave', resume);
  root.addEventListener('focusin', pause);
  root.addEventListener('focusout', function () { setTimeout(resume, 0); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if (active) resume();
    else schedule(config.delay);
  });

  async function refresh() {
    try {
      const response = await fetch(config.feedUrl, { credentials: 'omit', cache: config.decoNetwork ? 'default' : 'no-store', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error('Sales feed unavailable');
      const data = await response.json();
      if (data && Array.isArray(data.sales)) {
        setSales(data.sales);
        schedule(config.delay);
      } else if (config.decoNetwork) setSales([]);
    } catch {
      // The storefront stays usable when the feed is unavailable.
      if (config.decoNetwork) setSales([]);
    } finally {
      if (root.isConnected) setTimeout(refresh, 60000);
    }
  }

  if (config.feedUrl) refresh();
  else {
    setSales(config.sales);
    schedule(config.delay);
  }
})();
</script>`;
}
