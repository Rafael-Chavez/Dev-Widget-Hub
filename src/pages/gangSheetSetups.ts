import { gangSheetStorefront, validSheet } from './gangSheet';
import type { SheetSize } from './gangSheet';
import type { StorefrontFields } from './gangSheetStorefront';

export const gangSheetSetupPrefix = 'decostudio.gangSheetSetup.v1.';
export const gangSheetSetupNameLimit = 80;

export type GangSheetSetupSettings = {
  size: SheetSize;
  product: string;
  storefrontPage: string;
  checkoutEnabled: boolean;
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

function isSettings(value: unknown): value is GangSheetSetupSettings {
  return isRecord(value) && isRecord(value.size)
    && typeof value.size.width === 'number' && typeof value.size.length === 'number'
    && validSheet({ width: value.size.width, length: value.size.length })
    && typeof value.product === 'string' && typeof value.storefrontPage === 'string'
    && typeof value.checkoutEnabled === 'boolean'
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

function normalizeSetup(value: unknown): SavedGangSheetSetup | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || !/^[a-zA-Z0-9-]+$/.test(value.id)
      || typeof value.name !== 'string' || !value.name.trim() || value.name.length > gangSheetSetupNameLimit
      || typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt) || !isSettings(value.settings)) return;
  const verifiedKey = gangSheetVerificationKey(value.settings);
  return {
    id: value.id, name: value.name.trim(), updatedAt: value.updatedAt, settings: value.settings,
    fields: gangSheetSetupContext(value.settings) && isFields(value.fields) ? value.fields : undefined,
    verifiedKey: verifiedKey && value.verifiedKey === verifiedKey ? verifiedKey : undefined,
  };
}

export function readGangSheetSetup(id: string) {
  try {
    const setup = normalizeSetup(JSON.parse(localStorage.getItem(gangSheetSetupPrefix + id) ?? 'null'));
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
  const setup = normalizeSetup({ ...snapshot, id, name: name.trim(), updatedAt: Date.now() });
  if (!setup) throw new Error('Enter a setup name and valid sheet dimensions.');
  localStorage.setItem(gangSheetSetupPrefix + id, JSON.stringify(setup));
  return setup;
}
