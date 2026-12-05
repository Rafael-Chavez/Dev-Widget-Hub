import { newsletterEndpoint, newsletterRequestOptions, newsletterTimeoutMs } from './popupNewsletter';

export interface WheelPrize {
  id: string;
  name: string;
  heading: string;
  description: string;
  promoCode: string;
  probability: number;
  color: string;
}

export interface WheelSettings {
  prizes: WheelPrize[];
  bgColor: string;
  textColor: string;
  accentColor: string;
  wheelTitle: string;
  wheelSubtitle: string;
  buttonText: string;
  submissionUrl: string;
}

export function wheelWeight(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 0;
}

// These two functions also run inside the standalone embed.
export function pickWheelPrize(weights: number[], roll: number) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return -1;
  let remaining = roll * total;
  for (let index = 0; index < weights.length; index++) {
    remaining -= weights[index];
    if (remaining < 0) return index;
  }
  return -1;
}

export function wheelRotation(index: number, count: number) {
  return 6 * 360 - (index + 0.5) * 360 / count;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function hex(value: string, fallback: string) {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function labelColor(color: string) {
  const channels = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179 ? '#0b1220' : '#fff';
}

const styles = `
.dwh-wheel { box-sizing:border-box; width:100%; max-width:35rem; margin:auto; padding:clamp(16px,5%,30px); border-radius:18px; background:var(--wheel-bg); color:var(--wheel-text); font:400 1rem/1.4 system-ui,sans-serif; text-align:center; }
.dwh-wheel *, .dwh-wheel *::before { box-sizing:border-box; }
.dwh-wheel [hidden] { display:none; }
.dwh-wheel h2 { margin:0; color:inherit; font:750 clamp(1.3rem,4vw,1.9rem)/1.2 system-ui,sans-serif; overflow-wrap:anywhere; }
.dwh-wheel p { margin:.4rem 0 0; color:inherit; overflow-wrap:anywhere; }
.dwh-wheel-stage { position:relative; width:min(90%,17rem); margin:1.3rem auto 1rem; }
.dwh-wheel-pointer { position:absolute; z-index:1; top:-5px; left:50%; transform:translateX(-50%); width:0; height:0; border-inline:10px solid transparent; border-top:20px solid #fff; filter:drop-shadow(0 1px 2px #0f172a); }
.dwh-wheel-disc { position:relative; aspect-ratio:1; border-radius:50%; overflow:hidden; box-shadow:0 0 0 4px #ffffff60; transform:rotate(0deg); }
.dwh-wheel-disc::after { content:''; position:absolute; inset:42%; border-radius:50%; background:#fff; border:4px solid #e0e7ff; box-shadow:0 1px 5px #0005; }
.dwh-wheel-label { position:absolute; width:27%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:750; font-size:clamp(.55rem,2vw,.72rem); transform:translate(-50%,-50%); }
.dwh-wheel form { display:grid; gap:.55rem; margin:.75rem auto 0; max-width:21rem; }
.dwh-wheel form label { display:grid; gap:.25rem; text-align:left; font-size:.875rem; }
.dwh-wheel input,.dwh-wheel button { min-width:0; min-height:42px; border:1px solid transparent; border-radius:8px; padding:.55rem .75rem; font:inherit; }
.dwh-wheel input { background:#fff; color:#0f172a; }
.dwh-wheel button { background:var(--wheel-accent); color:var(--wheel-accent-text); font-weight:750; cursor:pointer; overflow-wrap:anywhere; }
.dwh-wheel button:disabled { opacity:.65; cursor:default; }
.dwh-wheel :is(input,button):focus-visible { outline:2px solid currentColor; outline-offset:2px; }
.dwh-wheel-result { padding:13px; margin:.75rem 0 0; border:1px solid #ffffff60; border-radius:10px; }
.dwh-wheel-code { display:flex; flex-wrap:wrap; justify-content:center; gap:.5rem; margin-top:.65rem; }
.dwh-wheel-code input { width:min(11rem,100%); text-align:center; font-family:monospace; }
.dwh-wheel-status:empty { display:none; }
`;

export function renderSpinningWheel(settings: WheelSettings, mode: 'embed' | 'preview' | 'animated-preview' = 'embed') {
  const preview = mode !== 'embed';
  const background = hex(settings.bgColor, '#1e1b4b');
  const textColor = hex(settings.textColor, '#e0e7ff');
  const accent = hex(settings.accentColor, '#6366f1');
  const weights = settings.prizes.map(({ probability }) => wheelWeight(probability));
  const endpoint = preview ? '' : newsletterEndpoint(settings.submissionUrl);
  const config = JSON.stringify({ weights, endpoint, animatePreview: mode === 'animated-preview', prizes: settings.prizes.map(({ name, heading, description, promoCode }) =>
    ({ name, heading, description, promoCode })) }).replace(/</g, '\\u003c');
  const angle = 360 / settings.prizes.length;
  const colors = settings.prizes.map((prize) => hex(prize.color, accent));
  const gradient = colors.map((color, index) => `${color} ${index * angle}deg ${(index + 1) * angle}deg`).join(', ');
  const labels = settings.prizes.map((prize, index) => {
    const radians = (index + 0.5) * angle * Math.PI / 180;
    const x = (50 + 32 * Math.sin(radians)).toFixed(2);
    const y = (50 - 32 * Math.cos(radians)).toFixed(2);
    return `<span class="dwh-wheel-label" style="left:${x}%;top:${y}%;color:${labelColor(colors[index])}">${escapeHtml(prize.name)}</span>`;
  }).join('');
  // Reserve unique IDs by nesting labels. Each script only initializes the wheel directly before it.
  return `<!-- Dev Widget Hub Spinning Wheel -->
<style>${styles}</style>
<section class="dwh-wheel" aria-label="Spinning Wheel" style="--wheel-bg:${background};--wheel-text:${textColor};--wheel-accent:${accent};--wheel-accent-text:${labelColor(accent)}">
  <h2>${escapeHtml(settings.wheelTitle.trim() || 'Spin & Win')}</h2>
  ${settings.wheelSubtitle.trim() ? `<p>${escapeHtml(settings.wheelSubtitle.trim())}</p>` : ''}
  <div class="dwh-wheel-stage" aria-hidden="true">
    <span class="dwh-wheel-pointer"></span>
    <div class="dwh-wheel-disc" style="background:conic-gradient(${gradient})">${labels}</div>
  </div>
  <form>
    ${settings.submissionUrl.trim() && (endpoint || preview)
      ? '<label>Email address <input type="email" name="email" autocomplete="email" required></label>' : ''}
    <button type="submit" disabled>${escapeHtml(settings.buttonText.trim() || 'Spin now')}</button>
  </form>
  <div class="dwh-wheel-result" hidden>
    <h2 tabindex="-1"></h2><p></p>
    <div class="dwh-wheel-code" hidden>
      <input type="text" aria-label="Promo code" readonly><button type="button">Copy code</button>
    </div>
  </div>
  <p class="dwh-wheel-status" role="status">${weights.some((weight) => weight > 0) ? '' : 'Give at least one prize a positive weight.'}</p>
</section>
<script>
  (function () {
    const root = document.currentScript.previousElementSibling;
    const config = ${config};
    const selectPrize = (${pickWheelPrize.toString()});
    const rotation = (${wheelRotation.toString()});
    const form = root.querySelector('form');
    const email = form.elements.namedItem('email');
    const spin = form.querySelector('button');
    const disc = root.querySelector('.dwh-wheel-disc');
    const result = root.querySelector('.dwh-wheel-result');
    const status = root.querySelector('.dwh-wheel-status');
    const code = result.querySelector('input');
    let busy = false;
    let choice = -1;
    spin.disabled = !config.weights.some(function (weight) { return weight > 0; });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (busy || spin.disabled || !form.reportValidity()) return;
      if (choice < 0) choice = selectPrize(config.weights, Math.random());
      if (choice < 0) return;
      busy = true;
      spin.disabled = true;
      const prize = config.prizes[choice];
      if (config.endpoint) {
        status.textContent = 'Submitting…';
        const controller = new AbortController();
        const timeout = setTimeout(function () { controller.abort(); }, ${newsletterTimeoutMs});
        try {
          const response = await fetch(config.endpoint, {
            ...${JSON.stringify(newsletterRequestOptions)},
            signal: controller.signal,
            body: JSON.stringify({ email: email.value.trim(), prize: prize.name }),
          });
          if (!response.ok) throw new Error('Submission failed');
        } catch {
          status.textContent = 'Could not submit your email. Try again.';
          spin.disabled = false;
          busy = false;
          return;
        } finally {
          clearTimeout(timeout);
        }
      }
      status.textContent = 'Spinning…';
      const stop = 'rotate(' + rotation(choice, config.prizes.length) + 'deg)';
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if ((config.animatePreview || !reducedMotion) && typeof disc.animate === 'function') {
        const animation = disc.animate([{ transform: 'rotate(0deg)' }, { transform: stop }], {
          duration: 2800, easing: 'cubic-bezier(.12,.62,.14,1)',
        });
        // Set the resting angle underneath the animation so it stays there when playback ends.
        disc.style.transform = stop;
        await animation.finished.catch(function () {});
      } else {
        disc.style.transform = stop;
      }
      const heading = result.querySelector('h2');
      heading.textContent = prize.heading.trim() || prize.name.trim() || 'Your result';
      result.querySelector('p').textContent = prize.description;
      code.value = prize.promoCode.trim();
      code.parentElement.hidden = !code.value;
      form.hidden = true;
      result.hidden = false;
      status.textContent = '';
      heading.focus({ preventScroll: true });
    });

    code.addEventListener('focus', function () { code.select(); });
    result.querySelector('button').addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText(code.value);
        status.textContent = 'Promo code copied.';
      } catch {
        code.focus();
        code.select();
        status.textContent = 'Select and copy the promo code.';
      }
    });
  })();
</script>`;
}
