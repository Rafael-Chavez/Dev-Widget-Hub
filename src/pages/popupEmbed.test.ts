import { createPopupEmbed, createPopupPreview, isPopupSelector, popupPresets, popupUrl } from './popupEmbed';

function parse(source: string): Document {
  return new DOMParser().parseFromString(source, 'text/html');
}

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
