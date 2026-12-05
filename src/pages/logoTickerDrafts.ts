import type { Logo, LogoTickerSettings } from './logoTickerEmbed';
import { committed, contentStore, createImageDraftStore, detailsStore, result } from './imageDraftStore';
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

const { database, list, read, save, rename } =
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
  const db = await database();
  const transaction = db.transaction([detailsStore, contentStore]);
  const content = transaction.objectStore(contentStore);
  // All three requests use the same snapshot. IndexedDB returns keys and values in key order.
  const [details, keys, values]: [LogoTickerDraftInfo[], IDBValidKey[], Pick<LogoTickerDraft, 'logos' | 'settings'>[]] =
    await Promise.all([
      result(transaction.objectStore(detailsStore).getAll()),
      result(content.getAllKeys()),
      result(content.getAll()),
    ]);
  const byId = new Map(keys.map((id, index) => [id, values[index]]));
  return details.map((draft) => {
    const stored = byId.get(draft.id);
    if (!stored) throw new Error('Draft content is missing');
    return { ...draft, ...stored };
  });
}

export async function restoreLogoTickerDrafts(drafts: LogoTickerDraft[]): Promise<{ imported: number; skipped: number }> {
  if (!drafts.length) return { imported: 0, skipped: 0 };
  const db = await database();
  const transaction = db.transaction([detailsStore, contentStore], 'readwrite');
  const details = transaction.objectStore(detailsStore);
  const content = transaction.objectStore(contentStore);
  const complete = committed(transaction);
  let imported = 0;
  let skipped = 0;

  drafts.forEach(({ id, name, updatedAt, logos, settings }) => {
    // Check and write in the same transaction so another tab cannot overwrite a draft mid-restore.
    const existing = details.getKey(id);
    existing.onsuccess = () => {
      if (existing.result !== undefined) {
        skipped++;
        return;
      }
      details.add({ id, name, updatedAt });
      content.put({ logos, settings }, id);
      imported++;
    };
  });
  await complete;
  return { imported, skipped };
}

export function saveLogoTickerDraft(
  name: string, content: LogoTickerContent, existingId?: string,
): Promise<LogoTickerDraftInfo> {
  return save(name, content, existingId);
}
