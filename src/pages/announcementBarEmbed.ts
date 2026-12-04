import type { resolveCampaignSchedule } from './popupSchedule';

export interface AnnouncementSettings {
  message: string;
  showCloseButton: boolean;
  rememberDismissal: boolean;
  position: 'top' | 'bottom';
  bgColor: string;
  bgType: 'solid' | 'gradient' | 'image';
  bgGradientStart: string;
  bgGradientEnd: string;
  bgImageUrl: string;
  textColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  actionType: 'none' | 'link' | 'button' | 'form';
  actionUrl: string;
  actionButtonText: string;
  formDestination: string;
  formPlaceholder: string;
  formButtonText: string;
  visualElement: 'none' | 'badge' | 'icon' | 'image' | 'countdown';
  visualBadgeText: string;
  visualIcon: string;
  visualImageUrl: string;
  countdownDate: string;
  displaySchedule: 'always' | 'first-visit' | 'time-limited';
  scheduleDays: number;
  campaignStart: string;
  campaignEnd: string;
  campaignTimeZone: string;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function announcementUrl(value: string, absolute = false): string {
  const input = value.trim();
  if (!input || Array.from(input).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '';
  const sitePath = input.startsWith('/') && !input.startsWith('//') && !input.startsWith('/\\');
  if (!absolute && (sitePath || (input.startsWith('#') && input.length > 1))) return input;
  if (!/^https?:\/\//i.test(input)) return '';
  try {
    const url = new URL(input);
    return url.protocol === 'https:' || (!absolute && url.protocol === 'http:') ? url.href : '';
  } catch {
    return '';
  }
}

function color(value: string, fallback: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

const barStyles = `
.dwh-announcement {
  box-sizing: border-box; position: fixed; inset-inline: 0; z-index: 1000;
  display: flex; align-items: center; gap: 8px; padding: 10px 14px;
  color: var(--dwh-bar-text); background: var(--dwh-bar-background);
  font: 600 14px/1.4 system-ui, sans-serif; text-align: center;
}
.dwh-announcement[hidden] { display: none; }
.dwh-announcement[data-position="top"] { top: 0; }
.dwh-announcement[data-position="bottom"] { bottom: 0; }
.dwh-announcement .dwh-bar-content {
  display: flex; align-items: center; justify-content: center; flex-wrap: wrap;
  flex: 1 1 auto; gap: 8px 12px; min-width: 0;
}
.dwh-announcement .dwh-bar-message { margin: 0; color: inherit; overflow-wrap: anywhere; font: inherit; }
.dwh-announcement .dwh-bar-button, .dwh-announcement .dwh-bar-badge {
  box-sizing: border-box; padding: 5px 12px; border: 0; border-radius: 999px;
  color: var(--dwh-bar-button-text); background: var(--dwh-bar-button);
  font: 700 13px/1.4 system-ui, sans-serif; text-decoration: none; overflow-wrap: anywhere;
}
.dwh-announcement .dwh-bar-link { color: inherit; text-decoration: underline; overflow-wrap: anywhere; }
.dwh-announcement button { cursor: pointer; }
.dwh-announcement .dwh-bar-close {
  flex: none; display: grid; place-items: center; width: 32px; height: 32px;
  padding: 0; background: transparent; border: 0; color: inherit; font: 400 24px/1 system-ui, sans-serif;
}
.dwh-announcement .dwh-bar-image { height: 30px; max-width: 100%; object-fit: contain; }
.dwh-announcement .dwh-bar-timer { font-variant-numeric: tabular-nums; }
.dwh-announcement .dwh-bar-form { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; max-width: 100%; }
.dwh-announcement .dwh-bar-email {
  box-sizing: border-box; max-width: 100%; min-width: 0; border: 1px solid #94a3b8;
  background: #fff; color: #0f172a; padding: 5px 8px; border-radius: 6px; font: 14px/1.4 system-ui, sans-serif;
}
.dwh-announcement :focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
`;

const barScript = `
(function () {
  const bar = document.currentScript.previousElementSibling;
  const { barId, preview, remember, schedule, days, countdown } = bar.dataset;
  const isPreview = preview === 'true';
  const { campaignStart, campaignEnd, campaignInvalid, previewTime } = bar.dataset;
  const key = 'dwh-announcement:' + barId + ':';
  const read = (name) => {
    try { return localStorage.getItem(key + name); } catch { return null; }
  };
  const write = (name, value) => {
    try { localStorage.setItem(key + name, value); } catch { /* Storage can be disabled. */ }
  };

  const status = isPreview ? document.querySelector('[data-preview-campaign-status]') : null;
  const report = (message) => {
    if (!status) return;
    status.textContent = message;
    status.hidden = false;
  };
  if (isPreview) {
    bar.addEventListener('click', (event) => {
      if (event.target.closest('a')) event.preventDefault();
    });
    bar.addEventListener('submit', (event) => event.preventDefault());
  }

  let countdownTimer;
  let campaignTimer;
  function canShowForVisitor(now) {
    if (isPreview) return true;
    if (remember === 'true' && read('dismissed') === '1') return;
    if (schedule === 'first-visit') {
      if (read('seen') === '1') return;
      write('seen', '1');
    }
    if (schedule === 'time-limited') {
      const firstSeen = Number(read('first-seen'));
      if (firstSeen && now - firstSeen >= Number(days) * 86400000) return;
      if (!firstSeen) write('first-seen', String(now));
    }
    return true;
  }

  function hide() {
    bar.hidden = true;
    clearInterval(countdownTimer);
    clearTimeout(campaignTimer);
  }

  const closeButton = bar.querySelector('.dwh-bar-close');
  if (closeButton) closeButton.addEventListener('click', () => {
    hide();
    report('Bar dismissed in this preview. Reset the preview to show it again.');
    if (!isPreview && remember === 'true') write('dismissed', '1');
  });

  const countdownLabel = bar.querySelector('.dwh-bar-timer');
  function startCountdown() {
    if (!countdownLabel) return;
    const end = new Date(countdown + 'T23:59:59').getTime();
    function tick() {
      const remaining = Math.ceil((end - Date.now()) / 1000);
      if (!Number.isFinite(remaining) || remaining <= 0) {
        countdownLabel.textContent = 'Expired';
        clearInterval(countdownTimer);
        return false;
      }
      countdownLabel.textContent = [
        Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24,
        Math.floor(remaining / 60) % 60, remaining % 60,
      ].map((part) => String(part).padStart(2, '0')).join(':');
      return true;
    }
    if (tick()) countdownTimer = setInterval(tick, 1000);
  }

  const simulated = isPreview && previewTime !== undefined;
  function checkAt(instant, now) {
    if (!simulated) campaignTimer = setTimeout(checkCampaign, Math.min(instant - now, 2147483647));
  }

  function checkCampaign() {
    if (campaignInvalid === 'true') {
      report('Hidden. Complete the campaign window to preview the bar.');
      return;
    }
    if (simulated && previewTime === 'invalid') {
      report('Hidden. Choose a valid preview time in the campaign time zone.');
      return;
    }
    const now = simulated ? Number(previewTime) : Date.now();
    if (campaignStart && now < Number(campaignStart)) {
      report('Hidden. The campaign has not started.');
      checkAt(Number(campaignStart), now);
      return;
    }
    if (campaignEnd && now >= Number(campaignEnd)) {
      hide();
      report('Hidden. The campaign has ended.');
      return;
    }
    if (bar.hidden) {
      if (!canShowForVisitor(now)) return;
      bar.hidden = false;
      startCountdown();
    }
    if (campaignEnd) {
      report('Visible. The campaign is active.');
      checkAt(Number(campaignEnd), now);
    }
  }

  checkCampaign();
})();
`;

function renderAction(settings: AnnouncementSettings): string {
  if (settings.actionType === 'form') {
    const url = announcementUrl(settings.formDestination, true);
    if (!url) return '';
    return `<form class="dwh-bar-form" method="post" action="${escapeHtml(url)}">
      <input class="dwh-bar-email" type="email" name="email" aria-label="Email address" placeholder="${escapeHtml(settings.formPlaceholder)}" required>
      <button class="dwh-bar-button" type="submit">${escapeHtml(settings.formButtonText.trim() || 'Sign up')}</button>
    </form>`;
  }

  if (settings.actionType === 'none') return '';
  const url = announcementUrl(settings.actionUrl);
  if (!url) return '';
  const actionClass = settings.actionType === 'link' ? 'dwh-bar-link' : 'dwh-bar-button';
  return `<a class="${actionClass}" href="${escapeHtml(url)}">${escapeHtml(settings.actionButtonText.trim() || 'Learn more')}</a>`;
}

function renderVisual(settings: AnnouncementSettings): string {
  switch (settings.visualElement) {
    case 'badge':
      return `<span class="dwh-bar-badge">${escapeHtml(settings.visualBadgeText)}</span>`;
    case 'icon':
      return `<span aria-hidden="true">${escapeHtml(settings.visualIcon)}</span>`;
    case 'image': {
      const url = announcementUrl(settings.visualImageUrl, true);
      return url ? `<img class="dwh-bar-image" src="${escapeHtml(url)}" alt="">` : '';
    }
    case 'countdown':
      return '<span class="dwh-bar-badge dwh-bar-timer"></span>';
    default:
      return '';
  }
}

export function renderAnnouncementBar(
  settings: AnnouncementSettings,
  id: string,
  campaign: ReturnType<typeof resolveCampaignSchedule>,
  preview = false,
  previewTime?: number | null,
): string {
  const foreground = color(settings.textColor, '#ffffff');
  const base = color(settings.bgColor, '#ec5b13');
  const button = color(settings.buttonBgColor, '#ffffff');
  const buttonText = color(settings.buttonTextColor, '#0f172a');
  const image = settings.bgType === 'image' ? announcementUrl(settings.bgImageUrl, true) : '';
  const cssImage = image.replace(/["\\]/g, (character) => '\\' + character);
  let background = base;
  if (settings.bgType === 'gradient') {
    background = `linear-gradient(135deg, ${color(settings.bgGradientStart, base)}, ${color(settings.bgGradientEnd, base)})`;
  } else if (cssImage) {
    background = `center / cover no-repeat url("${cssImage}") ${base}`;
  }
  const style = `--dwh-bar-text:${foreground};--dwh-bar-background:${background};--dwh-bar-button:${button};--dwh-bar-button-text:${buttonText}`;
  const days = Number.isFinite(settings.scheduleDays) ? Math.max(1, Math.floor(settings.scheduleDays)) : 7;

  return `<!-- Dev Widget Hub announcement bar -->
<style>${barStyles}</style>
<section aria-label="Announcement" class="dwh-announcement" hidden
  data-bar-id="${escapeHtml(id)}" data-preview="${preview}" data-position="${settings.position}"
  data-remember="${settings.showCloseButton && settings.rememberDismissal}" data-schedule="${settings.displaySchedule}" data-days="${days}"
  data-campaign-start="${campaign.schedule?.start ?? ''}" data-campaign-end="${campaign.schedule?.end ?? ''}"
  data-campaign-invalid="${Boolean(campaign.error)}"${preview && previewTime !== undefined ? ' data-preview-time="' + (previewTime ?? 'invalid') + '"' : ''}
  data-countdown="${escapeHtml(settings.countdownDate)}" style="${escapeHtml(style)}">
  <div class="dwh-bar-content">
    ${renderVisual(settings)}
    <p class="dwh-bar-message">${escapeHtml(settings.message)}</p>
    ${renderAction(settings)}
  </div>
  ${settings.showCloseButton ? '<button class="dwh-bar-close" type="button" aria-label="Dismiss announcement">×</button>' : ''}
</section>
<script>${barScript}</script>`;
}
