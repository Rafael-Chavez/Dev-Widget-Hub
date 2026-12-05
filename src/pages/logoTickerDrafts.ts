import type { Logo, LogoTickerSettings } from './logoTickerEmbed';
import { createImageDraftStore } from './imageDraftStore';
import type { ImageDraftInfo } from './imageDraftStore';

export { copyImageDraftName as copyLogoTickerDraftName, imageDraftNameLimit as logoTickerDraftNameLimit } from './imageDraftStore';
export type LogoTickerDraftInfo = ImageDraftInfo;

interface LogoTickerContent {
  logos: Logo[];
  settings: LogoTickerSettings;
}

export interface LogoTickerDraft extends LogoTickerDraftInfo {
  logos: Logo[];
  settings: Partial<LogoTickerSettings>;
}

const { list, read, readAll, restore, save, rename } =
  createImageDraftStore<Pick<LogoTickerDraft, 'logos' | 'settings'>>('decostudio-logo-ticker');

export function logoTickerDraftUrl(id: string): string {
  return '/logo-ticker?draft=' + encodeURIComponent(id);
}

export const listLogoTickerDrafts = list;
export const renameLogoTickerDraft = rename;

export async function readLogoTickerDraft(id: string): Promise<LogoTickerDraft | null> {
  const draft = await read(id);
  return draft ? { ...draft.info, ...draft.content } : null;
}

export async function readLogoTickerDraftsForBackup(): Promise<LogoTickerDraft[]> {
  return (await readAll()).map(({ info, content }) => ({ ...info, ...content }));
}

export function restoreLogoTickerDrafts(drafts: LogoTickerDraft[]): Promise<{ imported: number; skipped: number }> {
  return restore(drafts.map(({ id, name, updatedAt, logos, settings }) => ({
    info: { id, name, updatedAt },
    content: { logos, settings },
  })));
}

export function saveLogoTickerDraft(
  name: string, content: LogoTickerContent, existingId?: string,
): Promise<LogoTickerDraftInfo> {
  return save(name, content, existingId);
}
