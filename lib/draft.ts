// Listing drafts live in this browser only (no login), in IndexedDB so the photo fits too.

export type DraftFields = {
  title: string;
  price: string;
  category: string;
  description: string;
  email: string;
  name: string;
  location: string;
};

export type Draft = { fields: DraftFields; file: File | null; savedAt: number };

const DB = "marketplace";
const STORE = "drafts";
const KEY = "listing";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function loadDraft(): Promise<Draft | null> {
  try {
    return (await run<Draft | undefined>("readonly", (s) => s.get(KEY))) ?? null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft) {
  return run<IDBValidKey>("readwrite", (s) => s.put(draft, KEY));
}

export async function clearDraft() {
  try {
    await run<undefined>("readwrite", (s) => s.delete(KEY));
  } catch {
    // Nothing to clear, or storage unavailable.
  }
}
