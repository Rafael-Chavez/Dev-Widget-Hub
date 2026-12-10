import { gangSheetCustomerLink } from './gangSheet';
import { defaultGangSheetBranding, readGangSheetBrandingFragment } from './gangSheetBranding';
import { createGangSheetSetupBackup, parseGangSheetSetupBackup } from './gangSheetSetupBackup';
import { gangSheetSetupEmbed, gangSheetSetupPrefix, gangSheetVerificationKey, listGangSheetSetups, readGangSheetSetup, restoreGangSheetSetups, saveGangSheetSetup } from './gangSheetSetups';
import type { GangSheetSetupSettings, SavedGangSheetSetup } from './gangSheetSetups';

const settings: GangSheetSetupSettings = {
  size: { width: 22, length: 24 },
  product: 'https://shop.example/blank_product/42/Gang-Sheet',
  storefrontPage: 'https://shop.example/page/gang-sheets',
  checkoutEnabled: true,
  showInstructions: false,
  branding: {
    title: 'Studio & Co. "Custom"', titleFontSize: 46, titleAlignment: 'Center',
    background: '#273c54', cartButtonBackground: '#673ab7', cartButtonText: '#fff0a0', logo: 'data:image/webp;base64,TG9nbw==',
    logoSize: 100, logoAlignment: 'Right', embedHeight: 1200,
  },
  uploadField: '123',
  quantityInput: 'mq_8',
};
const setup: SavedGangSheetSetup = {
  id: 'standard',
  name: 'Standard sheet',
  updatedAt: 1000,
  settings,
  fields: {
    uploads: [{ id: '123', label: 'Upload your PNG' }],
    quantities: [{ id: 'mq_8', label: 'One sheet' }],
    uploadField: '123',
    quantityInput: 'mq_8',
  },
  verifiedKey: gangSheetVerificationKey(settings),
};

beforeEach(() => localStorage.clear());

test('restores the same settings, verified link, and unfinished setup in an empty browser', () => {
  const unfinished = { id: 'long', name: 'Long sheet', updatedAt: 900, settings: { ...settings, size: { width: 22, length: 48 }, storefrontPage: '' } };
  const backup = createGangSheetSetupBackup([setup, unfinished]);
  expect(restoreGangSheetSetups(parseGangSheetSetupBackup('\uFEFF' + backup))).toEqual({ imported: 2, skipped: 0 });
  expect(readGangSheetSetup('long')).toMatchObject(unfinished);
  expect(readGangSheetSetup('long')?.verifiedKey).toBeUndefined();
  const imported = readGangSheetSetup('standard');
  expect(imported).toEqual(setup);
  if (!imported) throw new Error('Expected a restored setup');
  const link = ({ size, product, storefrontPage, branding }: GangSheetSetupSettings) =>
    gangSheetCustomerLink('https://widgets.example', size, product, storefrontPage, branding);
  expect(link(imported.settings)).toBe(link(settings));
  expect(readGangSheetBrandingFragment(new URL(link(imported.settings)).hash)).toEqual({
    ...settings.branding, embedHeight: defaultGangSheetBranding.embedHeight,
  });
});

test('defaults old backups to the standard appearance and keeps checkout verification', () => {
  const legacy = JSON.parse(createGangSheetSetupBackup([setup]));
  delete legacy.setups[0].settings.branding;
  delete legacy.setups[0].settings.showInstructions;
  const [parsed] = parseGangSheetSetupBackup(JSON.stringify(legacy));
  expect(parsed.settings.showInstructions).toBe(true);
  expect(parsed.settings.branding).toEqual(defaultGangSheetBranding);
  expect(parsed.verifiedKey).toBe(setup.verifiedKey);
});

test('copies the saved appearance and instruction visibility into both types of embeds', () => {
  for (const checkoutEnabled of [true, false]) {
    const host = document.createElement('div');
    host.innerHTML = gangSheetSetupEmbed('https://widgets.example', { ...settings, checkoutEnabled });
    const frame = host.querySelector('iframe')!;
    const url = new URL(frame.src);
    expect(url.searchParams.get('instructions')).toBe('0');
    expect(frame.title).toBe(settings.branding.title);
    expect(frame.height).toBe(String(settings.branding.embedHeight));
    expect(readGangSheetBrandingFragment(url.hash)).toEqual({ ...settings.branding, embedHeight: defaultGangSheetBranding.embedHeight });
    expect(host.querySelector('[data-gang-sheet-checkout]')?.getAttribute('data-instructions'))
      .toBe(checkoutEnabled ? '0' : undefined);
  }
});

test('keeps the logo in older backups and applies the default size and alignment', () => {
  const legacy = JSON.parse(createGangSheetSetupBackup([setup]));
  delete legacy.setups[0].settings.branding.logoSize;
  delete legacy.setups[0].settings.branding.logoAlignment;
  const [parsed] = parseGangSheetSetupBackup(JSON.stringify(legacy));
  expect(parsed.settings.branding).toEqual({ ...settings.branding, logoSize: 64, logoAlignment: 'Left' });
  expect(parsed.verifiedKey).toBe(setup.verifiedKey);
});

test('keeps older title branding with responsive sizing and left alignment', () => {
  const legacy = JSON.parse(createGangSheetSetupBackup([setup]));
  delete legacy.setups[0].settings.branding.titleFontSize;
  delete legacy.setups[0].settings.branding.titleAlignment;
  const [parsed] = parseGangSheetSetupBackup(JSON.stringify(legacy));
  expect(parsed.settings.branding).toEqual({ ...settings.branding, titleFontSize: null, titleAlignment: 'Left' });
  expect(parsed.verifiedKey).toBe(setup.verifiedKey);
});

test('defaults older branded setups to a green cart button with automatic text color', () => {
  const legacy = JSON.parse(createGangSheetSetupBackup([setup]));
  delete legacy.setups[0].settings.branding.cartButtonBackground;
  delete legacy.setups[0].settings.branding.cartButtonText;
  const [parsed] = parseGangSheetSetupBackup(JSON.stringify(legacy));
  expect(parsed.settings.branding).toEqual({ ...settings.branding, cartButtonBackground: '#166534', cartButtonText: null });
  expect(parsed.verifiedKey).toBe(setup.verifiedKey);
});

test('keeps a changed local setup and only imports the differing backup once', () => {
  const local = saveGangSheetSetup(setup.id, 'Locally updated', { settings });
  const backup = parseGangSheetSetupBackup(createGangSheetSetupBackup([setup]));
  expect(restoreGangSheetSetups(backup)).toEqual({ imported: 1, skipped: 0 });
  expect(readGangSheetSetup(local.id)).toEqual(local);
  expect(listGangSheetSetups().find(saved => saved.id !== local.id)).toMatchObject({
    name: setup.name, settings, verifiedKey: setup.verifiedKey,
  });
  expect(restoreGangSheetSetups(backup)).toEqual({ imported: 0, skipped: 1 });
});

test('clears a verification record when the backed-up checkout settings no longer match', () => {
  const edited = { ...setup, settings: { ...settings, quantityInput: 'mq_9' } };
  const [parsed] = parseGangSheetSetupBackup(createGangSheetSetupBackup([edited]));
  expect(parsed.settings).toEqual(edited.settings);
  expect(parsed.verifiedKey).toBeUndefined();
});

test('rejects malformed, incompatible, or duplicate backups before restoring any setup', () => {
  const duplicate = createGangSheetSetupBackup([setup, setup]);
  const incompatible = createGangSheetSetupBackup([setup]).replace('"version": 1', '"version": 2');
  const invalidSetup = createGangSheetSetupBackup([{ ...setup, settings: { ...settings, size: { width: 100, length: 24 } } }]);
  expect(() => parseGangSheetSetupBackup('{')).toThrow(/valid JSON/);
  expect(() => parseGangSheetSetupBackup('[]')).toThrow(/Dev Widget Hub/);
  expect(() => parseGangSheetSetupBackup(incompatible)).toThrow(/version/);
  expect(() => parseGangSheetSetupBackup(duplicate)).toThrow(/duplicate/);
  expect(() => parseGangSheetSetupBackup(invalidSetup)).toThrow(/invalid/);
  expect(listGangSheetSetups()).toEqual([]);
});

test('rolls back newly imported setups if browser storage fills partway through', () => {
  const existing = saveGangSheetSetup('existing', 'Existing setup', { settings });
  const second = { ...setup, name: 'Second setup', id: 'second' };
  const save = Storage.prototype.setItem;
  const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (key === gangSheetSetupPrefix + second.id) throw new DOMException('Storage is full', 'QuotaExceededError');
    save.call(this, key, value);
  });
  try {
    expect(() => restoreGangSheetSetups([setup, second])).toThrow(/Storage is full/);
    expect(listGangSheetSetups()).toEqual([existing]);
  } finally {
    spy.mockRestore();
  }
});
