function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function color(value: string, fallback: string) {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

export interface CounterStat {
  label: string;
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
}

export function numberCounterEmbed(stats: CounterStat[], accent: string, background: string, animate: boolean) {
  const cards = stats.map(({ label, value, decimals, prefix, suffix }) => {
    const target = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    }).format(value);
    const display = escapeHtml(prefix + target + suffix);
    return `<div class="dwh-stats-card">
    <dt>${escapeHtml(label.trim() || 'Statistic')}</dt>
    <dd><span class="dwh-stats-accessible">${display}</span>
      <span aria-hidden="true"><span>${escapeHtml(prefix)}</span><span data-target="${value}" data-decimals="${decimals}">${target}</span><span>${escapeHtml(suffix)}</span></span>
    </dd>
  </div>`;
  }).join('\n  ');
  return `<!-- Dev Widget Hub Number Counter -->
<style>
.dwh-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr)); gap:12px; box-sizing:border-box; margin:0; padding:16px; font:1rem/1.35 system-ui,sans-serif; }
.dwh-stats-card { display:flex; min-width:0; flex-direction:column; gap:4px; padding:14px 10px; border:1px solid #64748b55; border-radius:12px; text-align:center; background:var(--dwh-stats-bg); color:var(--dwh-stats-ink); overflow-wrap:anywhere; }
.dwh-stats-card dt { order:1; font-size:.875rem; }
.dwh-stats-card dd { margin:0; font-size:1.55rem; font-weight:750; font-variant-numeric:tabular-nums; }
.dwh-stats-accessible { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
</style>
<dl class="dwh-stats" aria-label="Statistics" style="--dwh-stats-bg:${color(background, '#eef2ff')};--dwh-stats-ink:${color(accent, '#312e81')}">
  ${cards}
</dl>${animate ? `
<script>
(function () {
  const root = document.currentScript.previousElementSibling;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const values = Array.from(root.querySelectorAll('[data-target]'), function (node) {
    const decimals = Number(node.dataset.decimals);
    const format = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals,
    });
    node.textContent = format.format(0);
    return { node, end: Number(node.dataset.target), format };
  });
  const observer = new IntersectionObserver(function (entries) {
    if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
    observer.disconnect();
    let start;
    function frame(now) {
      if (start === undefined) start = now;
      const progress = motion.matches ? 1 : Math.min(1, (now - start) / 1100);
      values.forEach(function (value) {
        value.node.textContent = value.format.format(value.end * (1 - Math.pow(1 - progress, 3)));
      });
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  observer.observe(root);
})();
</script>` : ''}`;
}

export interface BackToTopSettings {
  label: string;
  position: 'left' | 'right';
  threshold: number;
  background: string;
  foreground: string;
  iconOnly: boolean;
  smooth: boolean;
}

export function backToTopEmbed(settings: BackToTopSettings) {
  const label = escapeHtml(settings.label.trim() || 'Back to top');
  return `<!-- Dev Widget Hub Back to Top -->
<style>
.dwh-scroll-top { position:fixed; bottom:calc(16px + env(safe-area-inset-bottom, 0px)); z-index:1000; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-sizing:border-box; min-width:44px; min-height:44px; max-width:calc(100% - 32px); padding:8px 12px; border:1px solid #64748b55; border-radius:999px; background:var(--dwh-top-bg); color:var(--dwh-top-ink); box-shadow:0 3px 12px #0f172a26; font:600 .875rem/1.25 system-ui,sans-serif; overflow-wrap:anywhere; cursor:pointer; }
.dwh-scroll-top[hidden] { display:none; }
.dwh-scroll-top:focus-visible { outline:2px solid #2563eb; outline-offset:3px; }
.dwh-scroll-top-arrow { flex:none; font-size:1.2em; }
.dwh-scroll-top-start { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
</style>
<button class="dwh-scroll-top" type="button" hidden aria-label="${label}" style="${settings.position === 'left' ? 'left' : 'right'}:16px;--dwh-top-bg:${color(settings.background, '#312e81')};--dwh-top-ink:${color(settings.foreground, '#ffffff')}">
  <span class="dwh-scroll-top-arrow" aria-hidden="true">↑</span>${settings.iconOnly ? '' : `<span>${label}</span>`}
</button>
<script>
(function () {
  const button = document.currentScript.previousElementSibling;
  const start = document.createElement('span');
  start.className = 'dwh-scroll-top-start';
  start.tabIndex = -1;
  start.textContent = 'Top of page';
  document.body.prepend(start);
  document.body.append(button);
  function update() {
    button.hidden = window.scrollY <= 0 || window.scrollY < ${settings.threshold};
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);
  button.addEventListener('click', function () {
    const smooth = ${settings.smooth} && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    start.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'instant' });
  });
  update();
})();
</script>`;
}

export function whatsappChatUrl(phone: string, message: string) {
  const number = phone.trim().replace(/[().\s-]/g, '').replace(/^\+/, '');
  if (!/^[1-9]\d{6,14}$/.test(number)) return '';
  const url = new URL('https://wa.me/' + number);
  if (message.trim()) url.searchParams.set('text', message.trim());
  return url.href;
}

export interface WhatsAppAppearance {
  label: string;
  welcome: string;
  position: 'inline' | 'bottom-left' | 'bottom-right';
  background: string;
  foreground: string;
}

export interface WhatsAppShortcut {
  label: string;
  message: string;
}

export const whatsAppMessageLimit = 500;
export const whatsAppShortcutLabelLimit = 48;

export function whatsappChatEmbed(settings: WhatsAppAppearance, phone: string, message: string, shortcuts: WhatsAppShortcut[]) {
  const label = escapeHtml(settings.label.trim() || 'Chat on WhatsApp');
  const welcome = escapeHtml(settings.welcome.trim());
  const shortcutButtons = shortcuts
    .filter(shortcut => shortcut.label.trim() && shortcut.message.trim())
    .map(shortcut => `<button type="button" data-message="${escapeHtml(shortcut.message.slice(0, whatsAppMessageLimit))}">${escapeHtml(shortcut.label.trim().slice(0, whatsAppShortcutLabelLimit))}</button>`)
    .join('\n');
  const url = whatsappChatUrl(phone, message);
  const floating = settings.position !== 'inline';
  const left = settings.position === 'bottom-left';
  const corner = left ? 'left:16px' : 'right:16px';
  const placement = floating
    ? `position:fixed;bottom:calc(16px + env(safe-area-inset-bottom, 0px));${corner};z-index:1000`
    : 'position:relative';
  const styling = `${placement};--dwh-chat-bg:${color(settings.background, '#166534')};--dwh-chat-ink:${color(settings.foreground, '#ffffff')}`;
  return `<!-- Dev Widget Hub WhatsApp Chat -->
<style>
.dwh-whatsapp-widget { display:block; width:max-content; max-width:100%; color:#16231a; font:1rem/1.45 system-ui,sans-serif; }
.dwh-whatsapp-widget:not(.is-floating) .dwh-whatsapp-panel { margin-top:8px; }
.dwh-whatsapp-widget.is-floating { max-width:calc(100% - 32px); }
.dwh-whatsapp-widget.is-floating .dwh-whatsapp-panel { position:absolute; right:0; bottom:calc(100% + 8px); max-width:none; }
.dwh-whatsapp-widget.is-left .dwh-whatsapp-panel { right:auto; left:0; }
.dwh-whatsapp-widget *, .dwh-whatsapp-widget { box-sizing:border-box; }
.dwh-whatsapp-widget :is(summary, button, textarea, a):focus-visible { outline:2px solid #2563eb; outline-offset:2px; }
.dwh-whatsapp-launcher, .dwh-whatsapp-continue { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; max-width:100%; padding:9px 14px; border:1px solid transparent; background:var(--dwh-chat-bg); color:var(--dwh-chat-ink); font:650 .94rem/1.25 system-ui,sans-serif; text-decoration:none; overflow-wrap:anywhere; cursor:pointer; }
.dwh-whatsapp-launcher { list-style:none; border-radius:999px; box-shadow:0 3px 12px #0f172a22; }
.dwh-whatsapp-launcher::-webkit-details-marker { display:none; }
.dwh-whatsapp-icon { display:inline-grid; place-items:center; flex:none; width:1.15em; height:.86em; border:2px solid currentColor; border-radius:.35em; font-size:1.1em; line-height:1; }
.dwh-whatsapp-panel { width:min(21rem, calc(100vw - 32px)); max-width:100%; max-height:calc(100vh - 78px); max-height:calc(100dvh - 78px - env(safe-area-inset-bottom, 0px)); overflow:auto; border:1px solid #d8e1d9; border-radius:16px; padding:14px; background:#fff; color:#16231a; box-shadow:0 10px 32px #0f172a24; }
.dwh-whatsapp-header { display:flex; gap:8px; align-items:center; justify-content:space-between; }
.dwh-whatsapp-header h2 { margin:0; color:inherit; font:700 1rem/1.25 system-ui,sans-serif; }
.dwh-whatsapp-panel p { margin:8px 0 12px; font-size:.9rem; white-space:pre-wrap; overflow-wrap:anywhere; }
.dwh-whatsapp-shortcuts { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px; }
.dwh-whatsapp-shortcuts button { max-width:100%; overflow-wrap:anywhere; }
.dwh-whatsapp-panel button:not(.dwh-whatsapp-continue) { border:1px solid #d8e1d9; border-radius:8px; background:#fff; color:inherit; font:600 .83rem/1.2 system-ui,sans-serif; padding:7px 9px; cursor:pointer; }
.dwh-whatsapp-panel label { display:grid; gap:4px; color:inherit; font-size:.86rem; font-weight:650; }
.dwh-whatsapp-panel textarea { width:100%; min-height:4rem; resize:vertical; border:1px solid #a9b9ae; border-radius:8px; padding:8px; background:#fff; color:inherit; font:400 .9rem/1.4 system-ui,sans-serif; }
.dwh-whatsapp-continue { width:100%; margin-top:10px; border-radius:8px; }
.dwh-whatsapp-continue:disabled { cursor:default; opacity:.65; }
</style>
<details class="dwh-whatsapp-widget${floating ? ' is-floating' : ''}${left ? ' is-left' : ''}" style="${styling}">
  <summary class="dwh-whatsapp-launcher"><span class="dwh-whatsapp-icon" aria-hidden="true">···</span><span>${label}</span></summary>
  <section class="dwh-whatsapp-panel" aria-label="WhatsApp chat">
    <header class="dwh-whatsapp-header"><h2>WhatsApp chat</h2><button type="button" data-close-chat aria-label="Close WhatsApp chat">×</button></header>
    ${welcome ? `<p>${welcome}</p>` : ''}
    ${shortcutButtons ? `<div class="dwh-whatsapp-shortcuts">${shortcutButtons}</div>` : ''}
    <label>Your message<textarea rows="3" maxlength="${whatsAppMessageLimit}">${escapeHtml(message.slice(0, whatsAppMessageLimit))}</textarea></label>
    ${url ? `<a class="dwh-whatsapp-continue" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Continue in WhatsApp</a>`
      : '<button class="dwh-whatsapp-continue" type="button" disabled>Continue in WhatsApp</button>'}
  </section>
</details>
<script>
(() => {
  const widget = document.currentScript?.previousElementSibling;
  if (!widget?.matches('.dwh-whatsapp-widget')) return;
  const launcher = widget.querySelector('summary');
  const message = widget.querySelector('textarea');
  const link = widget.querySelector('a.dwh-whatsapp-continue');
  const destination = link && new URL(link.href);

  function updateLink() {
    if (!destination) return;
    const text = message.value.trim();
    if (text) destination.searchParams.set('text', text);
    else destination.searchParams.delete('text');
    link.href = destination.href;
  }

  function closePanel() {
    widget.open = false;
    launcher.focus();
  }

  widget.querySelector('[data-close-chat]').addEventListener('click', closePanel);
  widget.addEventListener('keydown', event => {
    if (event.key === 'Escape' && widget.open) {
      event.stopPropagation();
      closePanel();
    }
  });
  widget.querySelectorAll('[data-message]').forEach(button => {
    button.addEventListener('click', () => {
      message.value = button.dataset.message;
      message.focus();
      message.setSelectionRange(message.value.length, message.value.length);
      updateLink();
    });
  });
  message.addEventListener('input', updateLink);
  updateLink();
})();
</script>`;
}
