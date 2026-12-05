export interface ImageDraftInfo {
  id: string;
  name: string;
  updatedAt: number;
}

export interface ImageDraft<Content> {
  info: ImageDraftInfo;
  content: Content;
}

export const imageDraftNameLimit = 80;
const detailsStore = 'draft-details';
const contentStore = 'draft-content';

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

  async function read(id: string): Promise<ImageDraft<Content> | null> {
    const db = await database();
    const transaction = db.transaction([detailsStore, contentStore]);
    const [info, content]: [ImageDraftInfo | undefined, Content | undefined] = await Promise.all([
      result(transaction.objectStore(detailsStore).get(id)),
      result(transaction.objectStore(contentStore).get(id)),
    ]);
    return info && content !== undefined ? { info, content } : null;
  }

  async function readAll(): Promise<ImageDraft<Content>[]> {
    const db = await database();
    const transaction = db.transaction([detailsStore, contentStore]);
    const content = transaction.objectStore(contentStore);
    // Read metadata and images from the same snapshot. Keys and values are returned in key order.
    const [details, keys, values]: [ImageDraftInfo[], IDBValidKey[], Content[]] = await Promise.all([
      result(transaction.objectStore(detailsStore).getAll()),
      result(content.getAllKeys()),
      result(content.getAll()),
    ]);
    const byId = new Map(keys.map((id, index) => [id, values[index]]));
    return details.map((info) => {
      const stored = byId.get(info.id);
      if (stored === undefined) throw new Error('Draft content is missing');
      return { info, content: stored };
    });
  }

  async function restore(drafts: ImageDraft<Content>[]): Promise<{ imported: number; skipped: number }> {
    if (!drafts.length) return { imported: 0, skipped: 0 };
    const db = await database();
    const transaction = db.transaction([detailsStore, contentStore], 'readwrite');
    const details = transaction.objectStore(detailsStore);
    const images = transaction.objectStore(contentStore);
    const complete = committed(transaction);
    let imported = 0;
    let skipped = 0;

    drafts.forEach(({ info, content }) => {
      // Check and write together so an import cannot overwrite a draft saved in another tab.
      const existing = details.getKey(info.id);
      existing.onsuccess = () => {
        if (existing.result !== undefined) {
          skipped++;
          return;
        }
        details.add(info);
        images.put(content, info.id);
        imported++;
      };
    });
    await complete;
    return { imported, skipped };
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

  return { list, read, readAll, restore, save, rename };
}
