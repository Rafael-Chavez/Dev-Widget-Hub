export interface ImageDraftInfo {
  id: string;
  name: string;
  updatedAt: number;
}

export const imageDraftNameLimit = 80;
export const detailsStore = 'draft-details';
export const contentStore = 'draft-content';

export function result<Value>(request: IDBRequest<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function committed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Draft write was rolled back'));
  });
}

function cleanName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > imageDraftNameLimit) throw new Error('Invalid draft name');
  return trimmed;
}

export function copyImageDraftName(name: string, drafts: ImageDraftInfo[]): string {
  const names = new Set(drafts.map((draft) => draft.name));
  let copy = 1;
  let candidate: string;
  do {
    const suffix = copy === 1 ? ' (copy)' : ' (copy ' + copy + ')';
    candidate = name.slice(0, imageDraftNameLimit - suffix.length).trimEnd() + suffix;
    copy++;
  } while (names.has(candidate));
  return candidate;
}

export function createImageDraftStore<Content>(databaseName: string) {
  let connection: Promise<IDBDatabase> | undefined;

  function database(): Promise<IDBDatabase> {
    if (!connection) {
      connection = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(databaseName, 1);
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

  async function list(): Promise<ImageDraftInfo[]> {
    const db = await database();
    const drafts: ImageDraftInfo[] = await result(db.transaction(detailsStore).objectStore(detailsStore).getAll());
    return drafts.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
  }

  async function read(id: string): Promise<{ info: ImageDraftInfo; content: Content } | null> {
    const db = await database();
    const transaction = db.transaction([detailsStore, contentStore]);
    const [info, content]: [ImageDraftInfo | undefined, Content | undefined] = await Promise.all([
      result(transaction.objectStore(detailsStore).get(id)),
      result(transaction.objectStore(contentStore).get(id)),
    ]);
    return info && content !== undefined ? { info, content } : null;
  }

  async function save(name: string, content: Content, existingId?: string): Promise<ImageDraftInfo> {
    const id = existingId ?? (globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2)));
    const draft = { id, name: cleanName(name), updatedAt: Date.now() };
    const db = await database();
    const transaction = db.transaction([detailsStore, contentStore], 'readwrite');
    const details = transaction.objectStore(detailsStore);
    if (existingId) details.put(draft);
    else details.add(draft);
    transaction.objectStore(contentStore).put(content, id);
    await committed(transaction);
    return draft;
  }

  async function rename(id: string, name: string): Promise<ImageDraftInfo> {
    const draft = { id, name: cleanName(name), updatedAt: Date.now() };
    const db = await database();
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

  return { database, list, read, save, rename };
}
