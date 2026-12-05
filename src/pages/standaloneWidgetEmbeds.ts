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
  position: 'inline' | 'bottom-left' | 'bottom-right';
  background: string;
  foreground: string;
}

export function whatsappChatEmbed(settings: WhatsAppAppearance, url: string) {
  const label = escapeHtml(settings.label.trim() || 'Chat on WhatsApp');
  const corner = settings.position === 'bottom-left' ? 'left:16px' : 'right:16px';
  const placement = settings.position === 'inline' ? 'position:relative' :
    `position:fixed;bottom:calc(16px + env(safe-area-inset-bottom, 0px));${corner};z-index:1000`;
  const styling = `${placement};--dwh-chat-bg:${color(settings.background, '#166534')};--dwh-chat-ink:${color(settings.foreground, '#ffffff')}`;
  return `<!-- Dev Widget Hub WhatsApp Chat -->
<style>
.dwh-whatsapp { display:inline-flex; align-items:center; justify-content:center; gap:8px; box-sizing:border-box; min-height:44px; max-width:calc(100% - 32px); padding:10px 16px; border:1px solid transparent; border-radius:999px; background:var(--dwh-chat-bg); color:var(--dwh-chat-ink); font:650 1rem/1.25 system-ui,sans-serif; text-decoration:none; overflow-wrap:anywhere; box-shadow:0 3px 12px #0f172a22; }
.dwh-whatsapp:focus-visible { outline:2px solid #2563eb; outline-offset:3px; }
.dwh-whatsapp-icon { display:inline-grid; place-items:center; flex:none; width:1.15em; height:.86em; border:2px solid currentColor; border-radius:.35em; font-size:1.1em; line-height:1; }
</style>
${url ? `<a class="dwh-whatsapp" style="${styling}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">` :
    `<span class="dwh-whatsapp" style="${styling}">`}
  <span class="dwh-whatsapp-icon" aria-hidden="true">···</span><span>${label}</span>
${url ? '</a>' : '</span>'}`;
}
