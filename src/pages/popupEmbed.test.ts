import {
  createPopupEmbed, createPopupPreview, describePopupRules, isPopupSelector,
  parsePopupPagePath, parsePopupPageRules, popupPresets, popupUrl, validPopupCooldown,
} from './popupEmbed';
import { campaignInstant, resolveCampaignSchedule } from './popupSchedule';
import { newsletterEndpoint } from './popupNewsletter';

function parse(source: string): Document {
  return new DOMParser().parseFromString(source, 'text/html');
}

test('renders a signup form and keeps the actual destination out of the preview', () => {
  const destination = 'https://example.com/api/newsletter';
  const settings = { ...popupPresets.newsletter, newsletterDestination: destination };
  const config = (html: Document) => JSON.parse(html.querySelector('script[type="application/json"]')!.textContent!);
  const embed = parse(createPopupEmbed(settings, 'newsletter-campaign'));
  const preview = parse(createPopupPreview(settings, true));
  expect(embed.querySelector('form input[type="email"][required]')).not.toBeNull();
  expect(preview.querySelector('dialog')?.outerHTML).toBe(embed.querySelector('dialog')?.outerHTML);
  expect(config(embed)).toMatchObject({ newsletterDestination: destination, analyticsCampaignId: 'newsletter-campaign' });
  expect(config(preview).newsletterDestination).toBeUndefined();
  expect(parse(createPopupEmbed(popupPresets.coupon)).querySelector('.dsp-signup')).toBeNull();
  expect(newsletterEndpoint('  ' + destination)).toBe(destination);
  expect(newsletterEndpoint('http://example.com/api/newsletter')).toBe('');
  expect(newsletterEndpoint('https://example.com/signup#form')).toBe('');
});

test('retains the supplied analytics ID across edits and leaves it out of previews', () => {
  const config = (html: string) => JSON.parse(parse(html).querySelector('script[type="application/json"]')!.textContent!);
  expect(config(createPopupEmbed(popupPresets.coupon, 'spring-offer')).analyticsCampaignId).toBe('spring-offer');
  expect(config(createPopupEmbed({ ...popupPresets.announcement, title: 'Edited offer' }, 'spring-offer')).analyticsCampaignId).toBe('spring-offer');
  expect(config(createPopupPreview(popupPresets.coupon, true)).analyticsCampaignId).toBeUndefined();
});

test('exports the countdown deadline in the selected zone and renders the configured expiration action', () => {
  const settings = { ...popupPresets.countdown, countdownEnd: '2026-12-12T09:00', campaignTimeZone: 'America/New_York' };
  const readConfig = (html: Document) => JSON.parse(html.querySelector('script[type="application/json"]')!.textContent!);
  const hide = parse(createPopupEmbed(settings));
  expect(readConfig(hide).countdown).toEqual({ end: Date.parse('2026-12-12T14:00:00Z'), action: 'hide' });
  expect(hide.querySelector('[role="timer"]')).not.toBeNull();
  expect(hide.querySelector('.dsp-countdown-followup')).toBeNull();

  const followUp = { ...settings, countdownAction: 'follow-up' as const, countdownMessage: 'Sale ended <today>' };
  const preview = parse(createPopupPreview(followUp, true));
  expect(preview.querySelector('.dsp-countdown-followup p')?.textContent).toBe('Sale ended <today>');
  expect(preview.querySelector('dialog')?.outerHTML).toBe(parse(createPopupEmbed(followUp)).querySelector('dialog')?.outerHTML);
  expect(readConfig(parse(createPopupEmbed(popupPresets.coupon))).countdown).toBeNull();
});

test('resolves campaign times in the chosen zone, including clock changes', () => {
  expect(campaignInstant('2026-06-12T09:00', 'America/New_York')).toBe(Date.parse('2026-06-12T13:00:00Z'));
  expect(campaignInstant('2026-12-12T09:00', 'Asia/Kolkata')).toBe(Date.parse('2026-12-12T03:30:00Z'));
  expect(campaignInstant('2026-03-08T02:30', 'America/New_York')).toBeNull();
  expect(campaignInstant('2026-11-01T01:30', 'America/New_York')).toBe(Date.parse('2026-11-01T05:30:00Z'));
  expect(campaignInstant('2026-02-30T09:00', 'UTC')).toBeNull();
  expect(resolveCampaignSchedule('', '', 'UTC')).toEqual({ schedule: null, error: '' });
  expect(resolveCampaignSchedule('2026-12-12T09:00', '2026-12-12T08:00', 'UTC').error).toMatch(/after start/);
});

test('exports absolute schedule bounds and keeps the simulated date in the preview', () => {
  const settings = { ...popupPresets.coupon, campaignStart: '2026-12-12T09:00', campaignEnd: '2026-12-12T12:00', campaignTimeZone: 'America/New_York' };
  const config = (html: string) => JSON.parse(parse(html).querySelector('script[type="application/json"]')!.textContent!);
  const embed = config(createPopupEmbed(settings));
  expect(embed.schedule).toEqual({ start: Date.parse('2026-12-12T14:00:00Z'), end: Date.parse('2026-12-12T17:00:00Z') });
  expect(embed.previewInstant).toBeUndefined();
  expect(config(createPopupPreview(settings, true, '/', '2026-12-12T12:00')).previewInstant).toBe(embed.schedule.end);
});

test('includes visitor history only in the behavior preview', () => {
  const settings = { ...popupPresets.coupon, dismissalCooldownDays: 7, campaignTimeZone: 'UTC' };
  const config = (html: string) => JSON.parse(parse(html).querySelector('script[type="application/json"]')!.textContent!);
  expect(config(createPopupPreview(settings, true)).previewScenario).toBe('first-visit');
  for (const scenario of ['recent-dismissal', 'expired-cooldown'] as const) {
    expect(config(createPopupPreview(settings, true, '/shop', '2026-12-12T12:00', scenario))).toMatchObject({
      previewScenario: scenario,
      previewPath: '/shop',
      previewInstant: Date.parse('2026-12-12T12:00:00Z'),
      dismissalCooldownDays: 7,
    });
    expect(config(createPopupPreview(settings, false, '/', '', scenario)).previewScenario).toBeUndefined();
  }
  expect(config(createPopupEmbed(settings)).previewScenario).toBeUndefined();
});

test('exports a coupon with a copy action and an announcement with a destination', () => {
  const coupon = parse(createPopupEmbed(popupPresets.coupon));
  expect(coupon.querySelector('code')?.textContent).toBe('SWEET15');
  expect(coupon.querySelector('[data-dsp-action="copy"]')?.textContent).toBe('Copy discount code');

  const announcement = parse(createPopupEmbed(popupPresets.announcement));
  expect(announcement.querySelector('dialog')?.classList.contains('dsp-sticky-bar')).toBe(true);
  expect(announcement.querySelector('[data-dsp-action="link"]')?.getAttribute('href')).toBe('/collections/new');
  expect(announcement.querySelector('.dsp-coupon')).toBeNull();

  const dismiss = parse(createPopupEmbed({ ...popupPresets.coupon, buttonAction: 'dismiss' }));
  expect(dismiss.querySelector('.dsp-primary')?.getAttribute('data-dsp-action')).toBe('dismiss');
});

test('uses the same popup markup and runtime in the responsive preview and embed', () => {
  const settings = {
    ...popupPresets.announcement,
    trigger: 'click' as const,
    clickSelector: '.open-offer',
    oncePerSession: false,
  };
  const embed = parse(createPopupEmbed(settings));
  const live = parse(createPopupPreview(settings, false));
  const testPreview = parse(createPopupPreview(settings, true));

  expect(live.querySelector('dialog')?.outerHTML).toBe(embed.querySelector('dialog')?.outerHTML);
  expect(testPreview.querySelector('dialog')?.outerHTML).toBe(embed.querySelector('dialog')?.outerHTML);
  expect(testPreview.querySelector('body > script')?.textContent).toBe(embed.querySelector('body > script')?.textContent);
  const config = JSON.parse(embed.querySelector('script[type="application/json"]')!.textContent!);
  expect(config).toMatchObject({ trigger: 'click', clickSelector: '.open-offer', oncePerSession: false });
});

test('keeps user-supplied labels as text and validates destinations and selectors', () => {
  const text = '<em>Today only</em>';
  const embed = parse(createPopupEmbed({ ...popupPresets.announcement, title: text }));
  expect(embed.querySelector('h2')?.textContent).toBe(text);
  expect(embed.querySelector('h2 em')).toBeNull();
  expect(popupUrl('/collections/new')).toBe('/collections/new');
  expect(popupUrl('https://example.com/collections')).toBe('https://example.com/collections');
  expect(popupUrl('mailto:hello@example.com')).toBe('');
  expect(isPopupSelector('[data-popup-trigger]')).toBe(true);
  expect(isPopupSelector('[')).toBe(false);
});

test('parses exact paths and section wildcards and rejects unsupported formats', () => {
  const { rules, invalid } = parsePopupPageRules(
    ' /products/*\n/checkout/\n/checkout\n/*\n\nhttps://example.com/cart\n//example.com\n/cart?view=1\n/shop/*/sale',
  );

  expect(rules).toEqual([
    { path: '/products', descendants: true },
    { path: '/checkout', descendants: false },
    { path: '/', descendants: true },
  ]);
  expect(invalid).toEqual(['https://example.com/cart', '//example.com', '/cart?view=1', '/shop/*/sale']);
  expect(parsePopupPagePath('/résumé/')).toBe('/r%C3%A9sum%C3%A9');
  expect(parsePopupPagePath('/products/*')).toBeNull();
});

test('summarizes the display rules and sends them to the preview and embed', () => {
  const settings = {
    ...popupPresets.coupon,
    includePages: '/products/*',
    excludePages: '/products/checkout',
    dismissalCooldownDays: 7,
  };
  const include = parsePopupPageRules(settings.includePages).rules;
  const exclude = parsePopupPageRules(settings.excludePages).rules;
  expect(describePopupRules(include, exclude, 7, true)).toBe(
    'Show on /products/*. Skip /products/checkout. After dismissal, wait 7 days in this browser. Show at most once per tab session.',
  );
  expect(describePopupRules([], [], 0, false)).toBe('Show on all pages. No cooldown after dismissal.');
  expect([0, 1, 365, 366, -1, 1.5, NaN].map(validPopupCooldown)).toEqual([
    true, true, true, false, false, false, false,
  ]);

  const getConfig = (html: string) => JSON.parse(parse(html).querySelector('script[type="application/json"]')!.textContent!);
  expect(getConfig(createPopupEmbed(settings))).toMatchObject({
    includePages: include,
    excludePages: exclude,
    dismissalCooldownDays: 7,
  });
  expect(getConfig(createPopupPreview(settings, true, '/products/demo/')).previewPath).toBe('/products/demo');
  expect(getConfig(createPopupPreview(settings, false)).previewPath).toBeUndefined();
});
