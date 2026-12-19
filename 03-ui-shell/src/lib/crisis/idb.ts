// Crisis Manager — IndexedDB wrapper (client-side persistence)
// All user accounts AND per-user runs live in the browser's IndexedDB.

export const DB_NAME = "crisis-manager-db";
export const DB_VERSION = 1;
export const STORE_USERS = "users";
export const STORE_RUNS = "runs";

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is browser-only"));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_USERS)) {
        db.createObjectStore(STORE_USERS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_RUNS)) {
        const runs = db.createObjectStore(STORE_RUNS, { keyPath: "id" });
        runs.createIndex("userId", "userId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export const idbPut = <T extends object>(store: string, value: T) => tx(store, "readwrite", (s) => s.put(value as never));
export const idbGet = <T>(store: string, key: string) => tx<T | undefined>(store, "readonly", (s) => s.get(key) as IDBRequest<T | undefined>);
export const idbGetAll = <T>(store: string) => tx<T[]>(store, "readonly", (s) => s.getAll() as IDBRequest<T[]>);

export async function getRunsForUser(userId: string) {
  const db = await openDB();
  return new Promise<any[]>((resolve, reject) => {
    const t = db.transaction(STORE_RUNS, "readonly");
    const idx = t.objectStore(STORE_RUNS).index("userId");
    const req = idx.getAll(userId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbDelete = (store: string, key: string) =>
  tx(store, "readwrite", (s) => s.delete(key) as unknown as IDBRequest<undefined>);
