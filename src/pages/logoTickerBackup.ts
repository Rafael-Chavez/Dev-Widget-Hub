import { logoTickerDraftNameLimit } from './logoTickerDrafts';
import type { LogoTickerDraft } from './logoTickerDrafts';
import { isGridColumnOption } from './logoTickerEmbed';
import type { Logo, LogoTickerSettings } from './logoTickerEmbed';

const format = 'decostudio.logo-ticker-drafts';
const version = 1;

export function createLogoTickerBackup(drafts: LogoTickerDraft[]): string {
  return JSON.stringify({ format, version, drafts }, null, 2);
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function identifier(value: unknown): value is string {
  return typeof value === 'string' && /^[\w.-]+$/.test(value);
}

const finiteNumber = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value);
const hexColor = (value: unknown): boolean => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
const boolean = (value: unknown): boolean => typeof value === 'boolean';

const settingChecks = {
  layout: (value) => value === 'ticker' || value === 'grid',
  gridColumnsDesktop: (value) => isGridColumnOption(value, 'desktop'),
  gridColumnsMobile: (value) => isGridColumnOption(value, 'mobile'),
  speed: finiteNumber,
  scrollDirection: (value) => value === 'left' || value === 'right',
  pauseOnHover: boolean,
  logoSize: finiteNumber,
  spacing: finiteNumber,
  logoSizeMobile: finiteNumber,
  spacingMobile: finiteNumber,
  bgColor: hexColor,
  bgType: (value) => value === 'solid' || value === 'gradient',
  gradientColor1: hexColor,
  gradientColor2: hexColor,
  gradientDirection: finiteNumber,
  cornerStyle: (value) => value === '0' || value === '8' || value === '50' || value === 'custom',
  cornerRadius: finiteNumber,
  logoColorScheme: (value) => value === 'original' || value === 'grayscale',
  openInNewTab: boolean,
} satisfies Record<keyof LogoTickerSettings, (value: unknown) => boolean>;

function checkSettings(value: unknown): value is Partial<LogoTickerSettings> {
  return record(value) && Object.entries(value).every(([key, field]) =>
    Object.prototype.hasOwnProperty.call(settingChecks, key) &&
    settingChecks[key as keyof LogoTickerSettings](field));
}

function restoreLogo(value: unknown): Logo | null {
  if (!record(value) || !identifier(value.id) || (value.type !== 'image' && value.type !== 'text')) return null;
  const { url, alt, text, textColor, fontSize, fontWeight, link } = value;
  if ([alt, text, link].some((field) => field !== undefined && typeof field !== 'string')) return null;
  if (url !== undefined && (typeof url !== 'string' ||
      (url !== '' && !/^data:image\/[a-z\d.+-]+;base64,[a-z\d+/]+={0,2}$/i.test(url)))) return null;
  if (textColor !== undefined && !hexColor(textColor)) return null;
  if (fontSize != null && !finiteNumber(fontSize)) return null;
  if (fontWeight !== undefined && fontWeight !== 'normal' && fontWeight !== 'bold' && fontWeight !== '900') return null;

  const logo: Logo = { id: value.id, type: value.type };
  if (typeof url === 'string') logo.url = url;
  if (typeof alt === 'string') logo.alt = alt;
  if (typeof text === 'string') logo.text = text;
  if (typeof textColor === 'string') logo.textColor = textColor;
  if (typeof fontSize === 'number') logo.fontSize = fontSize;
  if (typeof fontWeight === 'string') logo.fontWeight = fontWeight;
  if (typeof link === 'string') logo.link = link;
  return logo;
}

function restoreDraft(value: unknown): LogoTickerDraft | null {
  if (!record(value) || !identifier(value.id) || typeof value.name !== 'string' || !value.name.trim() ||
      value.name.length > logoTickerDraftNameLimit || typeof value.updatedAt !== 'number' ||
      !Number.isFinite(value.updatedAt) || !Array.isArray(value.logos) || !checkSettings(value.settings)) return null;
  const ids = new Set<string>();
  const logos: Logo[] = [];
  for (const item of value.logos as unknown[]) {
    const logo = restoreLogo(item);
    if (!logo || ids.has(logo.id)) return null;
    ids.add(logo.id);
    logos.push(logo);
  }
  return { id: value.id, name: value.name, updatedAt: value.updatedAt, logos, settings: value.settings };
}

export function parseLogoTickerBackup(text: string): LogoTickerDraft[] {
  let backup: unknown;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON. Choose a Logo Ticker backup.');
  }
  if (!record(backup) || backup.format !== format || !Array.isArray(backup.drafts)) {
    throw new Error('Choose a Dev Widget Hub Logo Ticker backup.');
  }
  if (backup.version !== version) throw new Error('This Logo Ticker backup version is not supported.');

  const drafts: LogoTickerDraft[] = [];
  const ids = new Set<string>();
  for (const entry of backup.drafts as unknown[]) {
    const draft = restoreDraft(entry);
    if (!draft || ids.has(draft.id)) throw new Error('The backup contains an invalid or duplicate draft. No drafts were restored.');
    ids.add(draft.id);
    drafts.push(draft);
  }
  return drafts;
}
