import { campaignInstant, localCampaignTimeZone, resolveCampaignSchedule } from './popupSchedule';
import { newsletterEndpoint, newsletterRequestOptions, newsletterTimeoutMs } from './popupNewsletter';

export type PopupPreset = 'coupon' | 'announcement' | 'countdown' | 'newsletter';
export type PopupLayout = 'modal' | 'left-pane' | 'right-pane' | 'sticky-bar';
export type PopupTrigger = 'delay' | 'click' | 'exit';
export type PopupAction = 'copy' | 'link' | 'dismiss';
export type PopupVisitorScenario = 'first-visit' | 'recent-dismissal' | 'expired-cooldown';
export type PopupCountdownAction = 'hide' | 'follow-up';

export interface PopupSettings {
  title: string;
  message: string;
  badge: string;
  imageUrl: string;
  imageAlt: string;
  coupon: string;
  buttonLabel: string;
  buttonAction: PopupAction;
  buttonUrl: string;
  dismissLabel: string;
  layout: PopupLayout;
  width: number;
  backdropBlur: boolean;
  background: string;
  headingColor: string;
  textColor: string;
  accent: string;
  buttonColor: string;
  couponBackground: string;
  couponColor: string;
  badgeColor: string;
  buttonRadius: number;
  trigger: PopupTrigger;
  delaySeconds: number;
  clickSelector: string;
  oncePerSession: boolean;
  includePages: string;
  excludePages: string;
  dismissalCooldownDays: number;
  campaignStart: string;
  campaignEnd: string;
  campaignTimeZone: string;
  countdownEnd: string;
  countdownAction: PopupCountdownAction;
  countdownMessage: string;
  newsletterEnabled: boolean;
  newsletterDestination: string;
}

const base: PopupSettings = {
  title: 'Take 15% off your first order',
  message: 'Use this code at checkout to save on your next order.',
  badge: 'Welcome offer',
  imageUrl: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=700&fit=crop',
  imageAlt: '',
  coupon: 'SWEET15',
  buttonLabel: 'Copy discount code',
  buttonAction: 'copy',
  buttonUrl: '',
  dismissLabel: 'No thanks',
  layout: 'modal',
  width: 540,
  backdropBlur: true,
  background: '#ffffff',
  headingColor: '#191b37',
  textColor: '#4d5570',
  accent: '#4539b8',
  buttonColor: '#ffffff',
  couponBackground: '#eeedff',
  couponColor: '#382b9f',
  badgeColor: '#4539b8',
  buttonRadius: 12,
  trigger: 'delay',
  delaySeconds: 6,
  clickSelector: '[data-popup-trigger]',
  oncePerSession: true,
  includePages: '',
  excludePages: '',
  dismissalCooldownDays: 0,
  campaignStart: '',
  campaignEnd: '',
  campaignTimeZone: localCampaignTimeZone(),
  countdownEnd: '',
  countdownAction: 'hide',
  countdownMessage: 'This offer has ended. Check back for the next one.',
  newsletterEnabled: false,
  newsletterDestination: '',
};

export const popupPresets: Record<PopupPreset, PopupSettings> = {
  coupon: base,
  announcement: {
    ...base,
    title: 'Our new collection is here',
    message: 'Explore the latest arrivals and find your next favorite.',
    badge: 'New arrivals',
    imageUrl: '',
    coupon: '',
    buttonLabel: 'Explore the collection',
    buttonAction: 'link',
    buttonUrl: '/collections/new',
    dismissLabel: 'Maybe later',
    layout: 'sticky-bar',
    delaySeconds: 3,
  },
  countdown: {
    ...base,
    title: 'Last chance to shop the sale',
    message: 'The offer ends when the timer reaches zero.',
    badge: 'Limited-time offer',
    imageUrl: '',
    coupon: '',
    buttonLabel: 'Shop the sale',
    buttonAction: 'link',
    buttonUrl: '/collections/sale',
    delaySeconds: 3,
  },
  newsletter: {
    ...base,
    title: 'Get the next update',
    message: 'Sign up for news, new arrivals, and offers in your inbox.',
    badge: '',
    imageUrl: '',
    coupon: '',
    buttonLabel: '',
    buttonAction: 'dismiss',
    newsletterEnabled: true,
  },
};

export function popupUrl(value: string): string {
  const input = value.trim();
  if (!input || Array.from(input).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return '';

  try {
    const url = new URL(input, 'https://example.com');
    return url.protocol === 'https:' || url.protocol === 'http:' ? input : '';
  } catch {
    return '';
  }
}

export function isPopupSelector(value: string): boolean {
  if (!value.trim()) return false;
  try {
    document.createDocumentFragment().querySelector(value);
    return true;
  } catch {
    return false;
  }
}

interface PopupPageRule {
  path: string;
  descendants: boolean;
}

export function parsePopupPagePath(input: string): string | null {
  const path = input.trim();
  if (!path.startsWith('/') || path.startsWith('//') || /[?#*\\\s]/.test(path)) return null;
  return new URL(path, 'https://example.com').pathname.replace(/\/+$/, '') || '/';
}

export function parsePopupPageRules(input: string): { rules: PopupPageRule[]; invalid: string[] } {
  const rules: PopupPageRule[] = [];
  const invalid: string[] = [];
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  for (const value of lines) {
    const descendants = value.endsWith('/*');
    const path = parsePopupPagePath(descendants ? value.slice(0, -1) : value);
    if (path === null) invalid.push(value);
    else if (!rules.some((rule) => rule.path === path && rule.descendants === descendants)) {
      rules.push({ path, descendants });
    }
  }
  return { rules, invalid };
}

export function validPopupCooldown(days: number): boolean {
  return Number.isInteger(days) && days >= 0 && days <= 365;
}

export function describePopupRules(
  include: PopupPageRule[], exclude: PopupPageRule[], cooldownDays: number, oncePerSession: boolean,
): string {
  const list = (rules: PopupPageRule[]) => rules.map(({ path, descendants }) => (
    descendants ? (path === '/' ? '/*' : path + '/*') : path
  )).join(', ');
  const pages = include.length ? 'Show on ' + list(include) : 'Show on all pages';
  const exclusions = exclude.length ? ' Skip ' + list(exclude) + '.' : '';
  const cooldown = cooldownDays
    ? ' After dismissal, wait ' + cooldownDays + (cooldownDays === 1 ? ' day' : ' days') + ' in this browser.'
    : ' No cooldown after dismissal.';
  return pages + '.' + exclusions + cooldown + (oncePerSession ? ' Show at most once per tab session.' : '');
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function cssColor(value: string, fallback: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value : fallback;
}

function numberInRange(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

type PopupMode = 'embed' | 'appearance' | 'behavior';

const popupCss = `
.dsp-root .dsp-dialog {
  all: initial;
  box-sizing: border-box;
  position: fixed;
  inset: auto;
  z-index: 2147483000;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 20px;
  background: var(--dsp-background);
  color: var(--dsp-text);
  box-shadow: 0 20px 56px #14163242;
  font: 400 16px/1.5 system-ui, sans-serif;
  width: min(var(--dsp-width), calc(100% - 32px));
  max-width: none;
  max-height: calc(100% - 32px);
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
.dsp-root .dsp-dialog:not([open]) { display: none; }
.dsp-root .dsp-dialog *, .dsp-root .dsp-dialog *::before { box-sizing: border-box; }
.dsp-root .dsp-dialog::backdrop { background: #1518338c; backdrop-filter: var(--dsp-blur); }
.dsp-root .dsp-modal { left: 50%; top: 50%; transform: translate(-50%, -50%); }
.dsp-root :is(.dsp-left-pane, .dsp-right-pane) { top: 16px; bottom: 16px; }
.dsp-root .dsp-left-pane { left: 16px; }
.dsp-root .dsp-right-pane { right: 16px; }
.dsp-root .dsp-sticky-bar { inset: auto 16px 16px; margin-inline: auto; width: min(100% - 32px, 70rem); }
.dsp-root .dsp-dialog .dsp-content { display: flex; min-width: 0; }
.dsp-root .dsp-dialog .dsp-image { width: 38%; flex: none; object-fit: cover; min-height: 0; }
.dsp-root :is(.dsp-left-pane, .dsp-right-pane) .dsp-content { flex-direction: column; }
.dsp-root :is(.dsp-left-pane, .dsp-right-pane) .dsp-image { width: 100%; max-height: 200px; }
.dsp-root .dsp-sticky-bar .dsp-image { width: min(25%, 160px); }
.dsp-root .dsp-dialog .dsp-copy { padding: 28px; padding-top: 45px; flex: 1; min-width: 0; }
.dsp-root .dsp-sticky-bar .dsp-copy { padding: 24px 52px 24px 24px; }
.dsp-root .dsp-dialog :is(h2, p) { margin: 0; }
.dsp-root .dsp-dialog h2 { color: var(--dsp-heading); font: 750 clamp(20px, 4vw, 29px)/1.15 system-ui, sans-serif; letter-spacing: -.035em; white-space: pre-line; }
.dsp-root .dsp-dialog .dsp-message { margin-top: 10px; white-space: pre-line; color: var(--dsp-text); }
.dsp-root .dsp-dialog .dsp-badge { display: block; margin-bottom: 8px; color: var(--dsp-badge); font-size: 13px; font-weight: 700; }
.dsp-root .dsp-dialog .dsp-coupon { display: block; width: fit-content; max-width: 100%; margin-top: 14px; padding: .4em .75em; border: 1px dashed currentColor; border-radius: 8px; background: var(--dsp-coupon-background); color: var(--dsp-coupon-color); font: 700 16px/1.5 ui-monospace, monospace; user-select: text; }
.dsp-root .dsp-dialog [hidden] { display: none !important; }
.dsp-root .dsp-dialog .dsp-countdown { display: block; width: fit-content; margin-top: 14px; padding: .4em .7em; border-radius: 8px; background: var(--dsp-coupon-background); color: var(--dsp-coupon-color); font: 700 17px/1.5 ui-monospace, monospace; }
.dsp-root .dsp-dialog .dsp-signup { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; margin-top: 16px; }
.dsp-root .dsp-dialog .dsp-signup label { display: grid; gap: 4px; min-width: min(100%, 145px); flex: 1; font-weight: 650; }
.dsp-root .dsp-dialog .dsp-signup input { width: 100%; min-height: 44px; padding: 8px 10px; border: 1px solid var(--dsp-text); border-radius: 8px; background: var(--dsp-background); color: var(--dsp-text); font: 16px system-ui, sans-serif; }
.dsp-root .dsp-dialog .dsp-signup input:focus-visible { outline: 2px solid var(--dsp-heading); outline-offset: 2px; }
.dsp-root .dsp-dialog .dsp-signup button:disabled { opacity: .65; cursor: wait; }
.dsp-root .dsp-dialog .dsp-signup-status:not(:empty) { margin-top: 8px; font-weight: 650; }
.dsp-root .dsp-dialog .dsp-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 12px; margin-top: 16px; }
.dsp-root .dsp-dialog :is(button, a) { box-sizing: border-box; font: 650 14px/1.3 system-ui, sans-serif; cursor: pointer; }
.dsp-root .dsp-dialog .dsp-primary { display: inline-flex; min-height: 44px; align-items: center; max-width: 100%; padding: 9px 14px; border: 0; border-radius: var(--dsp-radius); background: var(--dsp-accent); color: var(--dsp-button-color); text-align: left; text-decoration: none; }
.dsp-root .dsp-dialog .dsp-primary:hover { filter: brightness(.9); }
.dsp-root .dsp-dialog .dsp-dismiss { min-height: 44px; padding: 6px 0; border: 0; color: var(--dsp-text); background: transparent; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
.dsp-root .dsp-dialog .dsp-close { display: grid; place-items: center; position: absolute; inset: 5px 5px auto auto; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: var(--dsp-background); color: var(--dsp-heading); font-size: 24px; }
.dsp-root .dsp-dialog :is(button, a):focus-visible { outline: 2px solid var(--dsp-heading); outline-offset: 2px; }
.dsp-root .dsp-dialog .dsp-status { margin-top: 8px; color: var(--dsp-text); font-size: 13px; }
.dsp-root .dsp-dialog .dsp-status:empty { display: none; }
@media (max-width: 480px) {
  .dsp-root .dsp-dialog .dsp-content { flex-direction: column; }
  .dsp-root .dsp-dialog .dsp-image { width: 100%; max-height: 128px; }
  .dsp-root .dsp-dialog .dsp-copy { padding: 18px; }
  .dsp-root .dsp-dialog .dsp-content:not(:has(.dsp-image)) .dsp-copy { padding-top: 40px; }
}
`;

// This script is used verbatim by both the standalone embed and the editor iframe.
const popupRuntime = `
(() => {
  const root = document.currentScript.previousElementSibling;
  const dialog = root.querySelector('.dsp-dialog');
  const config = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  const status = root.querySelector('.dsp-status');
  const mode = root.dataset.mode;
  const storageKey = 'decostudio-popup:' + config.campaign;
  const dismissalKey = storageKey + ':dismissed';
  const cooldownMs = config.dismissalCooldownDays * 86400000;
  const previewScenario = mode === 'behavior' ? config.previewScenario : undefined;
  const previewStarted = config.previewInstant ?? Date.now();
  const realStarted = Date.now();
  const firstDismissal = previewScenario === 'recent-dismissal' ? previewStarted - 300000
    : previewScenario === 'expired-cooldown' ? previewStarted - cooldownMs : null;
  let lastDismissed = firstDismissal;
  let shown = false;
  let opener;
  let cancelEndTimer;
  let countdownTimer;
  const countdown = config.countdown;
  const activeContent = dialog.querySelector('.dsp-active-content');
  const remainingTime = dialog.querySelector('.dsp-countdown');
  const followUp = dialog.querySelector('.dsp-countdown-followup');

  function countdownNow() {
    return config.previewInstant == null ? Date.now() : config.previewInstant + Date.now() - realStarted;
  }

  function updateCountdown() {
    if (!countdown || !dialog.open) return;
    const remaining = countdown.end - countdownNow();
    if (remaining <= 0) {
      if (countdown.action === 'hide') {
        dialog.close();
        reportPreview(false, 'The countdown ended, so the popup is hidden.');
      } else {
        const moveFocus = activeContent.contains(document.activeElement);
        activeContent.hidden = true;
        followUp.hidden = false;
        dialog.setAttribute('aria-label', 'Offer ended');
        if (moveFocus) followUp.querySelector('h2').focus({ preventScroll: true });
        reportPreview(true, 'The countdown ended, so the follow-up message is shown.');
      }
      return;
    }

    const seconds = Math.ceil(remaining / 1000);
    const pad = (value) => String(value).padStart(2, '0');
    remainingTime.textContent = Math.floor(seconds / 86400) + 'd ' + pad(Math.floor(seconds / 3600) % 24)
      + 'h ' + pad(Math.floor(seconds / 60) % 60) + 'm ' + pad(seconds % 60) + 's';
    countdownTimer = setTimeout(updateCountdown, ((remaining - 1) % 1000) + 1);
  }

  function atTime(instant, callback) {
    let timer;
    function check() {
      const remaining = instant - Date.now();
      if (remaining <= 0) callback();
      else timer = setTimeout(check, Math.min(remaining, 2147483647));
    }
    check();
    return () => clearTimeout(timer);
  }

  function seenInSession() {
    try { return sessionStorage.getItem(storageKey) === '1'; }
    catch { return false; }
  }

  function cooldownIsActive() {
    if (!cooldownMs) return false;
    let stored = 0;
    if (mode === 'embed') {
      try { stored = Number(localStorage.getItem(dismissalKey)) || 0; }
      catch { /* The current page still remembers the dismissal. */ }
    }
    const latest = Math.max(lastDismissed ?? -Infinity, stored || -Infinity);
    return (config.previewInstant ?? Date.now()) - latest < cooldownMs;
  }

  function reportPreview(visible, reason) {
    if (mode === 'behavior') parent.postMessage({ type: 'decostudio-popup-preview', visible, reason }, '*');
  }

  function trackPopup(action) {
    if (mode !== 'embed' || !config.analyticsCampaignId) return;
    document.dispatchEvent(new CustomEvent('decostudio:popup-' + action, {
      detail: { campaignId: config.analyticsCampaignId },
    }));
  }

  function blockedReason() {
    const now = config.previewInstant ?? Date.now();
    if (config.schedule && now < config.schedule.start) return 'Scheduled: the campaign has not started.';
    if (config.schedule && now >= config.schedule.end) return 'Ended: the campaign is over.';
    const pathname = mode === 'embed' ? location.pathname.replace(new RegExp('/+$'), '') || '/' : config.previewPath;
    const matches = ({ path, descendants }) => pathname === path
      || (descendants && (path === '/' || pathname.startsWith(path + '/')));
    if (!pathname || config.excludePages.some(matches)) return 'The popup is excluded on this page.';
    if (config.includePages.length && !config.includePages.some(matches)) return 'This page is outside the include rules.';
    if (cooldownIsActive()) return 'The dismissal cooldown is active.';
    if (config.oncePerSession && (shown || seenInSession())) return 'This popup already opened in this tab session.';
    return '';
  }

  function openPopup(force = false) {
    if (dialog.open) return;
    const reason = force ? '' : blockedReason();
    if (reason || (!force && shown && config.trigger !== 'click')) {
      reportPreview(false, reason || 'This trigger already opened the popup on this visit.');
      return;
    }
    if (countdown?.action === 'hide' && countdownNow() >= countdown.end) {
      reportPreview(false, 'The countdown ended, so the popup is hidden.');
      return;
    }

    opener = document.activeElement;
    status.textContent = '';
    if (config.modal) dialog.showModal();
    else dialog.show();
    shown = true;
    if (previewScenario) {
      const trigger = { delay: 'The delay elapsed.', click: 'The test button was clicked.', exit: 'Exit intent was simulated.' }[config.trigger];
      const history = previewScenario === 'first-visit' && lastDismissed === null ? ' This visitor has no prior dismissal.'
        : !cooldownMs ? ' The dismissal cooldown is turned off.' : ' The dismissal cooldown has expired.';
      reportPreview(true, trigger + history);
    }

    if (mode === 'embed' && config.schedule) {
      cancelEndTimer = atTime(config.schedule.end, () => { if (dialog.open) dialog.close(); });
    }

    if (mode === 'embed' && config.oncePerSession) {
      try { sessionStorage.setItem(storageKey, '1'); }
      catch { /* The per-page guard still applies if storage is unavailable. */ }
    }
    updateCountdown();
    if (dialog.open) trackPopup('view');
  }

  function dismissPopup() {
    if (!dialog.open) return;
    clearTimeout(countdownTimer);
    if (cooldownMs && mode !== 'appearance') {
      lastDismissed = config.previewInstant ?? Date.now();
      if (mode === 'embed') {
        try { localStorage.setItem(dismissalKey, String(lastDismissed)); }
        catch { /* The current page still remembers the dismissal. */ }
      }
    }
    dialog.close();
    trackPopup('dismiss');
    reportPreview(false, 'You dismissed the popup.' + (cooldownMs ? ' The dismissal cooldown is active.' : ''));
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismissPopup();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancelEndTimer?.();
    clearTimeout(countdownTimer);
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
  });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !config.modal) dismissPopup();
  });

  dialog.addEventListener('click', async event => {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest('[data-dsp-action]');
    if (!target) {
      if (event.target === dialog && config.modal) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right
          || event.clientY < rect.top || event.clientY > rect.bottom) dismissPopup();
      }
      return;
    }

    switch (target.dataset.dspAction) {
      case 'dismiss':
        dismissPopup();
        break;
      case 'link':
        if (mode !== 'embed') {
          event.preventDefault();
          status.textContent = 'Opens ' + target.getAttribute('href') + ' on your site.';
        } else trackPopup('link-click');
        break;
      case 'copy':
        try {
          await navigator.clipboard.writeText(config.coupon);
          trackPopup('coupon-copy');
          status.textContent = 'Coupon code copied.';
        } catch {
          const code = dialog.querySelector('.dsp-coupon');
          const selection = window.getSelection();
          if (code && selection) {
            const range = document.createRange();
            range.selectNodeContents(code);
            selection.removeAllRanges();
            selection.addRange(range);
          }
          status.textContent = 'Copy the coupon code shown above.';
        }
        break;
    }
  });

  dialog.addEventListener('auxclick', event => {
    if (event.button === 1 && event.target instanceof Element && event.target.closest('[data-dsp-action="link"]')) {
      trackPopup('link-click');
    }
  });

  const signup = dialog.querySelector('.dsp-signup');
  if (signup) {
    const email = signup.querySelector('input');
    const submit = signup.querySelector('button');
    const feedback = dialog.querySelector('.dsp-signup-status');

    signup.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || signup.hidden || !signup.reportValidity()) return;
      submit.disabled = true;
      signup.setAttribute('aria-busy', 'true');
      feedback.textContent = 'Signing up…';
      try {
        if (mode === 'embed') {
          if (!config.newsletterDestination) throw new Error('Missing signup destination');
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), ${newsletterTimeoutMs});
          try {
            const response = await fetch(config.newsletterDestination, {
              ...${JSON.stringify(newsletterRequestOptions)},
              signal: controller.signal,
              body: JSON.stringify({ email: email.value.trim(), campaignId: config.analyticsCampaignId, test: false }),
            });
            if (!response.ok) throw new Error('Signup failed');
          } finally {
            clearTimeout(timer);
          }
        }
        email.value = '';
        signup.hidden = true;
        feedback.textContent = mode === 'embed' ? 'Thanks for signing up!' : 'Preview: signup succeeded. No email was sent.';
        if (dialog.open) feedback.focus({ preventScroll: true });
      } catch {
        feedback.textContent = 'We couldn’t sign you up. Please try again.';
      } finally {
        signup.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    });
  }

  if (mode !== 'embed') {
    document.querySelector('[data-dsp-test]')?.addEventListener('click', () => openPopup(mode === 'appearance'));
  }

  if (mode === 'appearance') {
    openPopup(true);
  } else if (config.trigger === 'delay') {
    const startDelay = () => {
      const delay = config.delaySeconds * 1000;
      if (mode === 'embed' && config.schedule) {
        const due = Math.max(Date.now() + delay, config.schedule.start);
        if (due < config.schedule.end) atTime(due, openPopup);
      } else setTimeout(openPopup, delay);
    };
    if (document.readyState === 'complete') startDelay();
    else window.addEventListener('load', startDelay, { once: true });
  } else if (config.trigger === 'click' && mode === 'embed') {
    try { document.querySelector(config.clickSelector); }
    catch { return; }
    document.addEventListener('click', event => {
      if (event.defaultPrevented || !(event.target instanceof Element) || root.contains(event.target)) return;
      if (event.target.closest(config.clickSelector)) openPopup();
    });
  } else if (config.trigger === 'exit' && mode === 'embed' && window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) {
    document.documentElement.addEventListener('mouseleave', event => {
      if (event.clientY <= 0) openPopup();
    });
  }
})();
`;

function renderPopup(
  settings: PopupSettings, mode: PopupMode = 'embed', previewPath = '/', previewDate = '',
  scenario: PopupVisitorScenario = 'first-visit', analyticsCampaignId?: string,
): string {
  const title = settings.title.trim();
  const picture = popupUrl(settings.imageUrl);
  const label = settings.buttonLabel.trim();
  const url = popupUrl(settings.buttonUrl);
  const coupon = settings.coupon.trim();
  const { schedule } = resolveCampaignSchedule(settings.campaignStart, settings.campaignEnd, settings.campaignTimeZone);
  const countdownEnd = settings.countdownEnd ? campaignInstant(settings.countdownEnd, settings.campaignTimeZone) : null;
  const countdown = countdownEnd === null ? null : { end: countdownEnd, action: settings.countdownAction };
  const campaign = JSON.stringify([
    title, settings.message, coupon, settings.layout, label, settings.buttonAction, url, picture, ...(countdown ? [countdown.end] : []),
  ]);
  const config = JSON.stringify({
    campaign,
    analyticsCampaignId,
    newsletterDestination: mode === 'embed' && settings.newsletterEnabled
      ? newsletterEndpoint(settings.newsletterDestination) : undefined,
    modal: settings.layout === 'modal',
    trigger: settings.trigger,
    delaySeconds: numberInRange(settings.delaySeconds, 1, 120, base.delaySeconds),
    clickSelector: settings.clickSelector.trim(),
    oncePerSession: settings.oncePerSession,
    includePages: parsePopupPageRules(settings.includePages).rules,
    excludePages: parsePopupPageRules(settings.excludePages).rules,
    dismissalCooldownDays: validPopupCooldown(settings.dismissalCooldownDays) ? settings.dismissalCooldownDays : 0,
    previewPath: mode === 'behavior' ? parsePopupPagePath(previewPath) : undefined,
    schedule,
    countdown,
    previewInstant: mode === 'behavior' && previewDate ? campaignInstant(previewDate, settings.campaignTimeZone) : undefined,
    previewScenario: mode === 'behavior' ? scenario : undefined,
    coupon,
  }).replace(/</g, '\\u003c');
  const styles = [
    '--dsp-width:' + numberInRange(settings.width, 260, 780, base.width) + 'px',
    '--dsp-blur:' + (settings.backdropBlur ? 'blur(5px)' : 'none'),
    '--dsp-background:' + cssColor(settings.background, base.background),
    '--dsp-heading:' + cssColor(settings.headingColor, base.headingColor),
    '--dsp-text:' + cssColor(settings.textColor, base.textColor),
    '--dsp-accent:' + cssColor(settings.accent, base.accent),
    '--dsp-button-color:' + cssColor(settings.buttonColor, base.buttonColor),
    '--dsp-coupon-background:' + cssColor(settings.couponBackground, base.couponBackground),
    '--dsp-coupon-color:' + cssColor(settings.couponColor, base.couponColor),
    '--dsp-badge:' + cssColor(settings.badgeColor, base.badgeColor),
    '--dsp-radius:' + numberInRange(settings.buttonRadius, 0, 50, base.buttonRadius) + 'px',
  ].join(';');

  let action = '';
  if (label) {
    if (settings.buttonAction === 'link' && url) {
      action = `<a class="dsp-primary" data-dsp-action="link" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
    } else if (settings.buttonAction === 'dismiss' || (settings.buttonAction === 'copy' && coupon)) {
      action = `<button type="button" class="dsp-primary" data-dsp-action="${settings.buttonAction}">${escapeHtml(label)}</button>`;
    }
  }

  const dismiss = settings.dismissLabel.trim();
  const secondary = dismiss ? `<button type="button" class="dsp-dismiss" data-dsp-action="dismiss">${escapeHtml(dismiss)}</button>` : '';
  return `<!-- DecoStudio Popup Widget -->
<style>${popupCss}</style>
<div class="dsp-root" data-mode="${mode}" style="${styles}">
  <script type="application/json">${config}</script>
  <dialog class="dsp-dialog dsp-${settings.layout}" aria-label="${escapeHtml(title || 'Popup')}">
    <div class="dsp-content">
      ${picture ? `<img class="dsp-image" src="${escapeHtml(picture)}" alt="${escapeHtml(settings.imageAlt)}">` : ''}
      <div class="dsp-copy">
        <div class="dsp-active-content">
          ${settings.badge.trim() ? `<span class="dsp-badge">${escapeHtml(settings.badge)}</span>` : ''}
          ${title ? `<h2>${escapeHtml(title)}</h2>` : ''}
          ${settings.message.trim() ? `<p class="dsp-message">${escapeHtml(settings.message)}</p>` : ''}
          ${countdown ? '<div class="dsp-countdown" role="timer" aria-label="Time remaining"></div>' : ''}
          ${coupon ? `<code class="dsp-coupon">${escapeHtml(coupon)}</code>` : ''}
          ${settings.newsletterEnabled ? `<form class="dsp-signup">
            <label>Email address <input type="email" name="email" autocomplete="email" maxlength="254" required></label>
            <button class="dsp-primary" type="submit">Sign up</button>
          </form>
          <p class="dsp-signup-status" role="status" tabindex="-1"></p>` : ''}
          ${action || secondary ? `<div class="dsp-actions">${action}${secondary}</div>` : ''}
        </div>
        ${countdown?.action === 'follow-up' ? `<div class="dsp-countdown-followup" hidden><h2 tabindex="-1">Offer ended</h2><p class="dsp-message">${escapeHtml(settings.countdownMessage.trim())}</p></div>` : ''}
        <p class="dsp-status" role="status"></p>
      </div>
      <button type="button" class="dsp-close" data-dsp-action="dismiss" aria-label="Close popup" autofocus>×</button>
    </div>
  </dialog>
</div>
<script>${popupRuntime}</script>`;
}

export function createPopupEmbed(settings: PopupSettings, campaignId?: string): string {
  return renderPopup(settings, 'embed', undefined, undefined, undefined, campaignId);
}

export function createPopupPreview(
  settings: PopupSettings, test: boolean, path = '/', date = '', scenario: PopupVisitorScenario = 'first-visit',
): string {
  const labels = { delay: 'Show popup now', click: 'Click to open popup', exit: 'Simulate desktop exit intent' };
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Popup preview</title>
<style>
  body { margin: 0; background: #edf0f8; color: #18203a; font: 16px/1.5 system-ui, sans-serif; }
  header { background: #fff; padding: 12px 20px; font-weight: 750; border-bottom: 1px solid #d1d7e8; }
  main { padding: 28px min(7vw, 40px); }
  h1 { max-width: 14ch; font-size: clamp(24px, 6vw, 40px); line-height: 1.1; margin: 0; }
  p { margin: 10px 0 14px; color: #394461; }
  button { font: 650 14px system-ui, sans-serif; cursor: pointer; }
  button[data-dsp-test] { min-height: 44px; padding: 10px 14px; border: 0; border-radius: 9px; background: #4539b8; color: white; }
</style>
<header>Sample storefront</header>
<main>
  <h1>Find something you love.</h1>
  <p>This page simulates a site with your popup installed.</p>
  ${!test || settings.trigger !== 'delay' ? `<button type="button" data-dsp-test>${test ? labels[settings.trigger] : 'Show preview again'}</button>` : ''}
</main>
${renderPopup(settings, test ? 'behavior' : 'appearance', path, date, scenario)}
</html>`;
}
