import { createLogoTickerBackup, parseLogoTickerBackup } from './logoTickerBackup';
import type { LogoTickerDraft } from './logoTickerDrafts';

const draft: LogoTickerDraft = {
  id: 'partner-draft',
  name: 'Partners',
  updatedAt: 1733000000000,
  logos: [
    { id: '1', type: 'text', text: 'Our partners', fontSize: 24, fontWeight: 'bold', textColor: '#000000' },
    { id: '17672943000000.42', type: 'image', url: 'data:image/png;base64,iVBORw0KGgo=', alt: 'Partner', link: '/partners' },
  ],
  settings: {
    layout: 'grid', gridColumnsDesktop: 6, gridColumnsMobile: 2,
    scrollDirection: 'right', pauseOnHover: false, logoSizeMobile: 50, spacing: 85,
    bgType: 'gradient', gradientColor1: '#3498db', gradientColor2: '#9b59b6',
  },
};

test('round-trips image data, item order, settings, identity and dates in a versioned backup', () => {
  const blank: LogoTickerDraft = { id: 'legacy', name: 'Blank', updatedAt: 0, logos: [], settings: { speed: 20 } };
  const json = createLogoTickerBackup([draft, blank]);
  expect(parseLogoTickerBackup('\uFEFF' + json)).toEqual([draft, blank]);
});

test('uses the default text size for an existing draft with a cleared font-size field', () => {
  const cleared = { ...draft, logos: [{ id: '1', type: 'text' as const, text: 'Partner', fontSize: NaN }] };
  expect(parseLogoTickerBackup(createLogoTickerBackup([cleared]))[0].logos[0])
    .toEqual({ id: '1', type: 'text', text: 'Partner' });
});

test('rejects bad JSON, another backup type, or an unsupported version', () => {
  expect(() => parseLogoTickerBackup('unreadable')).toThrow('not valid JSON');
  const json = createLogoTickerBackup([draft]);
  expect(() => parseLogoTickerBackup(json.replace('decostudio.logo-ticker-drafts', 'decostudio.popup-drafts')))
    .toThrow('Choose a Dev Widget Hub Logo Ticker backup.');
  expect(() => parseLogoTickerBackup(json.replace('"version": 1', '"version": 2'))).toThrow('version is not supported');
});

test('rejects duplicate drafts, duplicate item identities, and malformed content in any draft', () => {
  expect(() => parseLogoTickerBackup(createLogoTickerBackup([draft, draft]))).toThrow('invalid or duplicate draft');
  const duplicateItem = { ...draft, logos: [draft.logos[0], draft.logos[0]] };
  expect(() => parseLogoTickerBackup(createLogoTickerBackup([duplicateItem]))).toThrow('invalid or duplicate draft');
  const backup = JSON.parse(createLogoTickerBackup([draft, { ...draft, id: 'second' }]));
  backup.drafts[1].settings.pauseOnHover = 'false';
  expect(() => parseLogoTickerBackup(JSON.stringify(backup))).toThrow('No drafts were restored');
  backup.drafts[1].settings.pauseOnHover = false;
  backup.drafts[1].settings.gridColumnsMobile = 5;
  expect(() => parseLogoTickerBackup(JSON.stringify(backup))).toThrow('No drafts were restored');
  backup.drafts[1].settings.gridColumnsMobile = 'auto';
  backup.drafts[1].logos[1].url = 'https://example.com/not-an-uploaded-image.png';
  expect(() => parseLogoTickerBackup(JSON.stringify(backup))).toThrow('No drafts were restored');
});
