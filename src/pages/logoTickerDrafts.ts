import type { Logo, LogoTickerSettings } from './logoTickerEmbed';

export interface LogoTickerDraftInfo {
  id: string;
  name: string;
  updatedAt: number;
}

interface LogoTickerContent {
  logos: Logo[];
  settings: LogoTickerSettings;
}

export interface LogoTickerDraft extends LogoTickerDraftInfo {
  logos: Logo[];
  settings: Partial<LogoTickerSettings>;
}

export const logoTickerDraftNameLimit = 80;
const detailsStore = 'draft-details';
const contentStore = 'draft-content';
let connection: Promise<IDBDatabase> | undefined;

function database(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('decostudio-logo-ticker', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(detailsStore, { keyPath: 'id' });
        request.result.createObjectStore(contentStore);
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          connection = undefined;
        };
        db.onclose = () => { connection = undefined; };
        resolve(db);
      };
    }).catch((error) => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

function result<Value>(request: IDBRequest<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Draft write was rolled back'));
  });
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > logoTickerDraftNameLimit) throw new Error('Invalid draft name');
  return trimmed;
}

export function logoTickerDraftUrl(id: string): string {
  return '/logo-ticker?draft=' + encodeURIComponent(id);
}

export async function listLogoTickerDrafts(): Promise<LogoTickerDraftInfo[]> {
  const db = await database();
  const drafts: LogoTickerDraftInfo[] = await result(db.transaction(detailsStore).objectStore(detailsStore).getAll());
  return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
}

export async function readLogoTickerDraft(id: string): Promise<LogoTickerDraft | null> {
  const db = await database();
  const transaction = db.transaction([detailsStore, contentStore]);
  const [info, content]: [LogoTickerDraftInfo | undefined, Pick<LogoTickerDraft, 'logos' | 'settings'> | undefined] = await Promise.all([
    result(transaction.objectStore(detailsStore).get(id)),
    result(transaction.objectStore(contentStore).get(id)),
  ]);
  return info && content ? { ...info, ...content } : null;
}

export async function saveLogoTickerDraft(
  name: string, content: LogoTickerContent, existingId?: string,
): Promise<LogoTickerDraftInfo> {
  const db = await database();
  const id = existingId ?? (globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2)));
  const draft = { id, name: cleanName(name), updatedAt: Date.now() };
  const transaction = db.transaction([detailsStore, contentStore], 'readwrite');
  transaction.objectStore(detailsStore).put(draft);
  transaction.objectStore(contentStore).put(content, id);
  await committed(transaction);
  return draft;
}

export async function renameLogoTickerDraft(id: string, name: string): Promise<LogoTickerDraftInfo> {
  const db = await database();
  const draft = { id, name: cleanName(name), updatedAt: Date.now() };
  const transaction = db.transaction(detailsStore, 'readwrite');
  const store = transaction.objectStore(detailsStore);
  const current = store.get(id);
  current.onsuccess = () => {
    if (current.result) store.put(draft);
    else transaction.abort();
  };
  await committed(transaction);
  return draft;
}

export function copyLogoTickerDraftName(name: string, drafts: LogoTickerDraftInfo[]): string {
  const names = new Set(drafts.map((draft) => draft.name));
  let copy = 1;
  let candidate: string;
  do {
    const suffix = copy === 1 ? ' (copy)' : ' (copy ' + copy + ')';
    candidate = name.slice(0, logoTickerDraftNameLimit - suffix.length).trimEnd() + suffix;
    copy++;
  } while (names.has(candidate));
  return candidate;
}
