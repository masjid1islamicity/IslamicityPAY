import {
  OfflineQueuedTransaction,
  Transaction,
  InfaqTransactionRecord,
} from '../types';

const DB_NAME = 'islamicitypay_offline_db';
const DB_VERSION = 1;

const STORE_QUEUE = 'offline_transactions';
const STORE_SYNCED_TX = 'synced_ledger_transactions';
const STORE_SYNCED_INFAQ = 'synced_infaq_records';

export function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

export function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB tidak didukung di browser ini.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const queueStore = db.createObjectStore(STORE_QUEUE, {
          keyPath: 'queueId',
        });
        queueStore.createIndex('syncStatus', 'syncStatus', { unique: false });
        queueStore.createIndex('queuedAt', 'queuedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_SYNCED_TX)) {
        db.createObjectStore(STORE_SYNCED_TX, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_SYNCED_INFAQ)) {
        db.createObjectStore(STORE_SYNCED_INFAQ, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Gagal membuka IndexedDB offline store.'));
  });
}

function runTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openOfflineDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);

        req.onsuccess = () => resolve(req.result);
        req.onerror = () =>
          reject(req.error || new Error(`Operasi IndexedDB gagal pada ${storeName}`));

        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      })
  );
}

export async function enqueueOfflineTransaction(
  item: OfflineQueuedTransaction
): Promise<void> {
  await runTransaction(STORE_QUEUE, 'readwrite', (store) => store.put(item));
}

export async function getAllQueuedTransactions(): Promise<OfflineQueuedTransaction[]> {
  if (!isIndexedDbSupported()) return [];
  try {
    const items = await runTransaction<OfflineQueuedTransaction[]>(
      STORE_QUEUE,
      'readonly',
      (store) => store.getAll()
    );
    return (items || []).sort(
      (a, b) => new Date(b.queuedAt).getTime() - new Date(a.queuedAt).getTime()
    );
  } catch {
    return [];
  }
}

export async function updateQueuedTransaction(
  queueId: string,
  patch: Partial<OfflineQueuedTransaction>
): Promise<OfflineQueuedTransaction | null> {
  const existing = await runTransaction<OfflineQueuedTransaction | undefined>(
    STORE_QUEUE,
    'readonly',
    (store) => store.get(queueId)
  );
  if (!existing) return null;

  const updated: OfflineQueuedTransaction = {
    ...existing,
    ...patch,
  };
  await runTransaction(STORE_QUEUE, 'readwrite', (store) => store.put(updated));
  return updated;
}

export async function deleteQueuedTransaction(queueId: string): Promise<void> {
  await runTransaction(STORE_QUEUE, 'readwrite', (store) => store.delete(queueId));
}

export async function clearSyncedQueueEntries(): Promise<void> {
  const all = await getAllQueuedTransactions();
  const syncedIds = all
    .filter((item) => item.syncStatus === 'SYNCED')
    .map((item) => item.queueId);

  if (syncedIds.length === 0) return;

  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    const store = tx.objectStore(STORE_QUEUE);
    syncedIds.forEach((id) => store.delete(id));
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveSyncedLedgerTransaction(txItem: Transaction): Promise<void> {
  if (!isIndexedDbSupported()) return;
  await runTransaction(STORE_SYNCED_TX, 'readwrite', (store) => store.put(txItem));
}

export async function getAllSyncedLedgerTransactions(): Promise<Transaction[]> {
  if (!isIndexedDbSupported()) return [];
  try {
    const items = await runTransaction<Transaction[]>(
      STORE_SYNCED_TX,
      'readonly',
      (store) => store.getAll()
    );
    return (items || []).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch {
    return [];
  }
}

export async function saveSyncedInfaqRecord(
  rec: InfaqTransactionRecord
): Promise<void> {
  if (!isIndexedDbSupported()) return;
  await runTransaction(STORE_SYNCED_INFAQ, 'readwrite', (store) => store.put(rec));
}

export async function getAllSyncedInfaqRecords(): Promise<InfaqTransactionRecord[]> {
  if (!isIndexedDbSupported()) return [];
  try {
    const items = await runTransaction<InfaqTransactionRecord[]>(
      STORE_SYNCED_INFAQ,
      'readonly',
      (store) => store.getAll()
    );
    return (items || []).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch {
    return [];
  }
}
