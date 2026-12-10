import {
  deleteGangSheetSetup, duplicateGangSheetSetup, gangSheetSetupNameLimit, gangSheetSetupPrefix, gangSheetVerificationKey,
  listGangSheetSetups, readGangSheetSetup, renameGangSheetSetup, saveGangSheetSetup, verifySavedGangSheetSetup,
} from './gangSheetSetups';
import type { GangSheetSetupSnapshot } from './gangSheetSetups';
import { defaultGangSheetBranding } from './gangSheetBranding';

const snapshot: GangSheetSetupSnapshot = {
  settings: {
    size: { width: 22, length: 24 },
    product: 'https://print.example/blank_product/42/Gang-Sheet',
    storefrontPage: 'https://print.example/page/gang-sheets',
    checkoutEnabled: true,
    showInstructions: true,
    branding: defaultGangSheetBranding,
    uploadField: '123',
    quantityInput: 'mq_8',
  },
  fields: {
    uploads: [{ id: '123', label: 'Upload your PNG' }],
    quantities: [{ id: 'mq_8', label: 'One sheet' }],
    uploadField: '123',
    quantityInput: 'mq_8',
  },
};

beforeEach(() => localStorage.clear());

test('records a successful cart test for the matching saved checkout settings', () => {
  const setup = saveGangSheetSetup('standard', 'Standard sheet', snapshot);
  const testedKey = gangSheetVerificationKey(setup.settings);
  expect(verifySavedGangSheetSetup(setup.id, testedKey)).toBe(true);
  expect(readGangSheetSetup(setup.id)).toEqual({ ...setup, verifiedKey: testedKey });
});

test('does not verify changed checkout settings or recreate a deleted setup', () => {
  const original = saveGangSheetSetup('standard', 'Standard sheet', snapshot);
  const testedKey = gangSheetVerificationKey(original.settings);
  const resized = saveGangSheetSetup(original.id, original.name, {
    ...snapshot, settings: { ...snapshot.settings, size: { width: 22, length: 48 } },
  });
  expect(verifySavedGangSheetSetup(original.id, testedKey)).toBe(false);
  expect(readGangSheetSetup(original.id)).toEqual(resized);
  deleteGangSheetSetup(resized);
  expect(verifySavedGangSheetSetup(original.id, testedKey)).toBe(false);
  expect(readGangSheetSetup(original.id)).toBeUndefined();
});

test('reopens independent named setups with their selection labels and verified link settings', () => {
  const verifiedKey = gangSheetVerificationKey(snapshot.settings);
  saveGangSheetSetup('first', '  Standard sheet  ', { ...snapshot, verifiedKey });
  saveGangSheetSetup('second', 'Long sheet', {
    settings: { ...snapshot.settings, size: { width: 22, length: 48 }, product: 'https://print.example/blank_product/43/Long-Sheet' },
  });
  expect(readGangSheetSetup('first')).toMatchObject({ ...snapshot, name: 'Standard sheet', verifiedKey });
  expect(readGangSheetSetup('second')?.settings.size.length).toBe(48);
  expect(readGangSheetSetup('second')?.verifiedKey).toBeUndefined();
  expect(listGangSheetSetups().map(setup => setup.id).sort()).toEqual(['first', 'second']);
});

test('does not restore checkout verification for a different size, product, page, or field', () => {
  const verifiedKey = gangSheetVerificationKey(snapshot.settings);
  for (const overrides of [
    { size: { width: 22, length: 48 } },
    { product: 'https://print.example/blank_product/43/Long-Sheet' },
    { storefrontPage: 'https://print.example/page/other' },
    { uploadField: '321' },
    { quantityInput: 'mq_9' },
  ]) {
    saveGangSheetSetup('changed', 'Changed setup', { settings: { ...snapshot.settings, ...overrides }, verifiedKey });
    expect(readGangSheetSetup('changed')?.verifiedKey).toBeUndefined();
  }
});

test('ignores an unreadable setup and keeps other records available', () => {
  localStorage.setItem(gangSheetSetupPrefix + 'broken', '{');
  saveGangSheetSetup('working', 'Working setup', snapshot);
  expect(listGangSheetSetups().map(setup => setup.id)).toEqual(['working']);
});

test('removes only the selected saved setup when another setup has the same name', () => {
  const duplicate = saveGangSheetSetup('remove', 'Standard sheet', snapshot);
  const keep = saveGangSheetSetup('keep', 'Standard sheet', snapshot);
  expect(deleteGangSheetSetup(duplicate)).toBe(true);
  expect(readGangSheetSetup(duplicate.id)).toBeUndefined();
  expect(listGangSheetSetups()).toEqual([keep]);
});

test('keeps a setup that changed after its deletion prompt was opened', () => {
  const previous = saveGangSheetSetup('setup', 'Standard sheet', snapshot);
  const current = saveGangSheetSetup('setup', 'Renamed sheet', snapshot);
  expect(deleteGangSheetSetup(previous)).toBe(false);
  expect(readGangSheetSetup(current.id)).toEqual(current);
});

test('renames a saved setup while preserving its field selections and verification', () => {
  const verifiedKey = gangSheetVerificationKey(snapshot.settings);
  saveGangSheetSetup('standard', 'Standard sheet', { ...snapshot, verifiedKey });
  expect(renameGangSheetSetup('standard', '  Storefront sheet  ')).toMatchObject({
    ...snapshot, id: 'standard', name: 'Storefront sheet', verifiedKey,
  });
  expect(readGangSheetSetup('standard')?.name).toBe('Storefront sheet');
  expect(renameGangSheetSetup('missing', 'Unused')).toBeUndefined();
});

test('creates distinct duplicates and keeps verification scoped to the copied settings', () => {
  const name = 'A'.repeat(gangSheetSetupNameLimit);
  const verifiedKey = gangSheetVerificationKey(snapshot.settings);
  const original = saveGangSheetSetup('standard', name, { ...snapshot, verifiedKey });
  const copy = duplicateGangSheetSetup(original.id, 'copy');
  const secondCopy = duplicateGangSheetSetup(original.id, 'second-copy');
  expect(copy).toMatchObject({ ...snapshot, id: 'copy', verifiedKey });
  expect(copy?.name).toBe(name.slice(0, -7) + ' (copy)');
  expect(secondCopy?.name).toBe(name.slice(0, -9) + ' (copy 2)');
  expect(() => duplicateGangSheetSetup(original.id, original.id)).toThrow(/already exists/);
  if (!copy) throw new Error('Expected a copied setup');
  const edited = saveGangSheetSetup(copy.id, 'Long copy', {
    ...copy, settings: { ...copy.settings, size: { width: 22, length: 48 } },
  });
  expect(edited.verifiedKey).toBeUndefined();
  expect(readGangSheetSetup(original.id)).toEqual(original);
});
