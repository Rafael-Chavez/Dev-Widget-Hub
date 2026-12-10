import { gangSheetCartEmbed, gangSheetEmbed, gangSheetStorefront, productUrl, validSheet } from './gangSheet';
import type { SheetSize } from './gangSheet';
import { normalizeGangSheetBranding } from './gangSheetBranding';
import type { GangSheetBranding } from './gangSheetBranding';
import type { StorefrontFields } from './gangSheetStorefront';

export const gangSheetSetupPrefix = 'decostudio.gangSheetSetup.v1.';
export const gangSheetSetupNameLimit = 80;

export type GangSheetSetupSettings = {
  size: SheetSize;
  product: string;
  storefrontPage: string;
  checkoutEnabled: boolean;
  showInstructions: boolean;
  branding: GangSheetBranding;
  uploadField: string;
  quantityInput: string;
};
export type GangSheetSetupSnapshot = {
  settings: GangSheetSetupSettings;
  fields?: StorefrontFields;
  verifiedKey?: string;
};
export type SavedGangSheetSetup = GangSheetSetupSnapshot & {
  id: string;
  name: string;
  updatedAt: number;
};

export function gangSheetSetupEmbed(origin: string, settings: GangSheetSetupSettings) {
  const { size, product, checkoutEnabled, showInstructions, branding, uploadField, quantityInput } = settings;
  const checkout = productUrl(product);
  if (!validSheet(size) || !checkout) return '';
  return checkoutEnabled ? gangSheetCartEmbed(origin, size, checkout, uploadField.trim(), quantityInput.trim(), showInstructions, branding)
    : gangSheetEmbed(origin, size, checkout, showInstructions, branding);
}

export function gangSheetSetupContext(settings: GangSheetSetupSettings) {
  const connection = settings.checkoutEnabled && gangSheetStorefront(settings.product, settings.storefrontPage, settings.size);
  return connection ? JSON.stringify([connection.product.url, connection.url.href, settings.size.width, settings.size.length]) : '';
}

export function gangSheetVerificationKey(settings: GangSheetSetupSettings) {
  const context = gangSheetSetupContext(settings);
  const upload = settings.uploadField.trim();
  const quantity = settings.quantityInput.trim();
  return context && /^[1-9][0-9]*$/.test(upload) && /^mq_[0-9]+$/.test(quantity)
    ? JSON.stringify([context, upload, quantity]) : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSettings(value: unknown): value is Omit<GangSheetSetupSettings, 'showInstructions' | 'branding'> & {
  showInstructions?: boolean;
  branding?: unknown;
} {
  return isRecord(value) && isRecord(value.size)
    && typeof value.size.width === 'number' && typeof value.size.length === 'number'
    && validSheet({ width: value.size.width, length: value.size.length })
    && typeof value.product === 'string' && typeof value.storefrontPage === 'string'
    && typeof value.checkoutEnabled === 'boolean'
    && (value.showInstructions === undefined || typeof value.showInstructions === 'boolean')
    && typeof value.uploadField === 'string' && typeof value.quantityInput === 'string';
}

function isFieldList(value: unknown, pattern: RegExp) {
  return Array.isArray(value) && value.every((field: unknown) =>
    isRecord(field) && typeof field.id === 'string' && pattern.test(field.id)
    && typeof field.label === 'string' && field.label.length <= 100);
}

function isFields(value: unknown): value is StorefrontFields {
  return isRecord(value) && typeof value.uploadField === 'string' && typeof value.quantityInput === 'string'
    && isFieldList(value.uploads, /^[1-9][0-9]*$/) && isFieldList(value.quantities, /^mq_[0-9]+$/);
}

export function normalizeGangSheetSetup(value: unknown): SavedGangSheetSetup | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || !/^[a-zA-Z0-9-]+$/.test(value.id)
      || typeof value.name !== 'string' || !value.name.trim() || value.name.length > gangSheetSetupNameLimit
      || typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt) || !isSettings(value.settings)) return;
  const { size, product, storefrontPage, checkoutEnabled, showInstructions = true, branding, uploadField, quantityInput } = value.settings;
  const settings = {
    size: { width: size.width, length: size.length }, product, storefrontPage, checkoutEnabled, showInstructions, uploadField, quantityInput,
    branding: normalizeGangSheetBranding(branding),
  };
  const verifiedKey = gangSheetVerificationKey(settings);
  const fields = gangSheetSetupContext(settings) && isFields(value.fields) ? value.fields : undefined;
  return {
    id: value.id, name: value.name.trim(), updatedAt: value.updatedAt, settings,
    fields: fields ? {
      uploads: fields.uploads.map(({ id, label }) => ({ id, label })),
      quantities: fields.quantities.map(({ id, label }) => ({ id, label })),
      uploadField: fields.uploadField,
      quantityInput: fields.quantityInput,
    } : undefined,
    verifiedKey: verifiedKey && value.verifiedKey === verifiedKey ? verifiedKey : undefined,
  };
}

export function readGangSheetSetup(id: string) {
  try {
    const setup = normalizeGangSheetSetup(JSON.parse(localStorage.getItem(gangSheetSetupPrefix + id) ?? 'null'));
    return setup?.id === id ? setup : undefined;
  } catch {
    return undefined;
  }
}

export function listGangSheetSetups() {
  try {
    const setups: SavedGangSheetSetup[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith(gangSheetSetupPrefix)) continue;
      const setup = readGangSheetSetup(key.slice(gangSheetSetupPrefix.length));
      if (setup) setups.push(setup);
    }
    return setups.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function saveGangSheetSetup(id: string, name: string, snapshot: GangSheetSetupSnapshot) {
  const setup = normalizeGangSheetSetup({ ...snapshot, id, name: name.trim(), updatedAt: Date.now() });
  if (!setup) throw new Error('Enter a setup name and valid sheet dimensions.');
  localStorage.setItem(gangSheetSetupPrefix + id, JSON.stringify(setup));
  return setup;
}

export function renameGangSheetSetup(id: string, name: string) {
  const setup = readGangSheetSetup(id);
  return setup ? saveGangSheetSetup(id, name, setup) : undefined;
}

export function verifySavedGangSheetSetup(id: string, testedKey: string) {
  const setup = readGangSheetSetup(id);
  if (!setup || !testedKey || gangSheetVerificationKey(setup.settings) !== testedKey) return false;
  localStorage.setItem(gangSheetSetupPrefix + id, JSON.stringify({ ...setup, verifiedKey: testedKey }));
  return true;
}

export function duplicateGangSheetSetup(id: string, copyId: string) {
  const setup = readGangSheetSetup(id);
  if (!setup) return undefined;
  if (localStorage.getItem(gangSheetSetupPrefix + copyId) !== null) {
    throw new Error('A setup with this ID already exists.');
  }
  const names = new Set(listGangSheetSetups().map(saved => saved.name));
  for (let index = 1; ; index += 1) {
    const suffix = index === 1 ? ' (copy)' : ' (copy ' + index + ')';
    const name = setup.name.slice(0, gangSheetSetupNameLimit - suffix.length).trimEnd() + suffix;
    if (!names.has(name)) return saveGangSheetSetup(copyId, name, setup);
  }
}

export function deleteGangSheetSetup(setup: SavedGangSheetSetup) {
  const key = gangSheetSetupPrefix + setup.id;
  const raw = localStorage.getItem(key);
  if (raw === null) return false;
  const current = normalizeGangSheetSetup(JSON.parse(raw));
  if (!current || JSON.stringify(current) !== JSON.stringify(setup)) return false;
  localStorage.removeItem(key);
  return true;
}

function setupContents({ name, settings, fields, verifiedKey }: SavedGangSheetSetup) {
  return JSON.stringify([name, settings, fields, verifiedKey]);
}

export function restoreGangSheetSetups(setups: SavedGangSheetSetup[]) {
  const contents = new Set(listGangSheetSetups().map(setupContents));
  const added = new Map<string, string>();
  let skipped = 0;

  try {
    for (const setup of setups) {
      const content = setupContents(setup);
      if (contents.has(content)) {
        skipped += 1;
        continue;
      }

      let id = setup.id;
      let suffix = 1;
      while (localStorage.getItem(gangSheetSetupPrefix + id) !== null) {
        id = setup.id + '-import-' + suffix;
        suffix += 1;
      }
      const key = gangSheetSetupPrefix + id;
      const json = JSON.stringify({ ...setup, id });
      localStorage.setItem(key, json);
      added.set(key, json);
      contents.add(content);
    }
  } catch (error) {
    for (const [key, json] of Array.from(added)) {
      if (localStorage.getItem(key) === json) localStorage.removeItem(key);
    }
    throw error;
  }

  return { imported: added.size, skipped };
}
