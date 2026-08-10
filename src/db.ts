import type { Receipt } from './types';

const DB_NAME = 'receipt-keeper';
const DB_VERSION = 1;
const STORE_NAME = 'receipts';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const request = fn(tx.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

export function getAllReceipts(): Promise<Receipt[]> {
  return withStore('readonly', (store) => store.getAll());
}

export function putReceipt(receipt: Receipt): Promise<IDBValidKey> {
  return withStore('readwrite', (store) => store.put(receipt));
}

export function deleteReceipt(id: string): Promise<undefined> {
  return withStore('readwrite', (store) => store.delete(id));
}
