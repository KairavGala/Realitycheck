import { SavedSimulation } from '../types/savedSimulation';

export const DB_NAME = 'realitycheck_db';
export const DB_VERSION = 1;
export const STORE_NAME = 'saved_simulations';

let dbInitFailed = false;
let testOverrideDisabled = false;

/**
 * Allows test suites to explicitly simulate an IndexedDB failure or disabled environment.
 */
export function setIndexedDBDisabledForTesting(disabled: boolean): void {
  testOverrideDisabled = disabled;
  if (!disabled) {
    dbInitFailed = false;
  }
}

/**
 * Checks whether IndexedDB is available and functional in the current environment.
 */
export function isIndexedDBAvailable(): boolean {
  if (testOverrideDisabled) return false;
  if (dbInitFailed) return false;
  if (typeof window === 'undefined') return false;
  try {
    return (
      'indexedDB' in window &&
      window.indexedDB !== null &&
      typeof window.indexedDB.open === 'function'
    );
  } catch {
    return false;
  }
}

/**
 * Returns whether persistent storage (IndexedDB) is currently active and healthy.
 */
export function isPersistentStorage(): boolean {
  return isIndexedDBAvailable() && !dbInitFailed;
}

/**
 * Returns the active storage engine type.
 */
export function getStorageMode(): 'indexeddb' | 'memory' {
  return isPersistentStorage() ? 'indexeddb' : 'memory';
}

// In-memory fallback map for non-IndexedDB environments (e.g. headless runners or private storage blocks)
const inMemoryStore = new Map<string, SavedSimulation>();

/**
 * Opens or upgrades the IndexedDB database instance.
 */
export function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      return reject(new Error('IndexedDB is not available in this environment.'));
    }

    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('by_scenarioId', 'scenarioId', { unique: false });
          store.createIndex('by_updatedAt', 'updatedAt', { unique: false });
          store.createIndex('by_createdAt', 'createdAt', { unique: false });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        dbInitFailed = true;
        reject(request.error || new Error('Failed to open IndexedDB database.'));
      };

      request.onblocked = () => {
        dbInitFailed = true;
        reject(new Error('Database open blocked by another active connection.'));
      };
    } catch (err) {
      dbInitFailed = true;
      reject(err);
    }
  });
}

/**
 * Fetches all saved simulation records from IndexedDB (or fallback store).
 */
export async function getAllRecords(): Promise<SavedSimulation[]> {
  if (!isPersistentStorage()) {
    return Array.from(inMemoryStore.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const results = (request.result || []) as SavedSimulation[];
          // Sort descending by updatedAt
          results.sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
          resolve(results);
        };

        request.onerror = () => {
          reject(request.error || new Error('Failed to retrieve simulations from database.'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    dbInitFailed = true;
    console.warn('IndexedDB unavailable on read; falling back to temporary in-memory store:', err);
    return Array.from(inMemoryStore.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }
}

/**
 * Retrieves a single saved simulation by ID.
 */
export async function getRecordById(id: string): Promise<SavedSimulation | null> {
  if (!isPersistentStorage()) {
    return inMemoryStore.get(id) || null;
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => {
          resolve((request.result as SavedSimulation) || null);
        };

        request.onerror = () => {
          reject(request.error || new Error(`Failed to retrieve simulation with ID ${id}.`));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    dbInitFailed = true;
    return inMemoryStore.get(id) || null;
  }
}

/**
 * Puts (inserts or updates) a simulation record into the database.
 */
export async function putRecord(record: SavedSimulation): Promise<SavedSimulation> {
  if (!isPersistentStorage()) {
    inMemoryStore.set(record.id, record);
    return record;
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(record);

        request.onsuccess = () => {
          resolve(record);
        };

        request.onerror = () => {
          reject(request.error || new Error('Failed to save simulation record to database.'));
        };

        tx.onerror = () => {
          reject(tx.error || new Error('IndexedDB transaction failed.'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    dbInitFailed = true;
    // Keep in-memory copy so user doesn't immediately lose data in-session, but throw clear warning
    inMemoryStore.set(record.id, record);
    throw new Error(
      `Failed to write to persistent IndexedDB (${err instanceof Error ? err.message : String(err)}). Saved to temporary session memory only.`
    );
  }
}

/**
 * Deletes a simulation record from the database by ID.
 */
export async function deleteRecord(id: string): Promise<void> {
  if (!isPersistentStorage()) {
    inMemoryStore.delete(id);
    return;
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => {
          resolve();
        };

        request.onerror = () => {
          reject(request.error || new Error(`Failed to delete simulation with ID ${id}.`));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    dbInitFailed = true;
    inMemoryStore.delete(id);
  }
}

/**
 * Clears all simulation records from the store.
 */
export async function clearAllRecords(): Promise<void> {
  inMemoryStore.clear();

  if (!isPersistentStorage()) {
    return;
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => {
          resolve();
        };

        request.onerror = () => {
          reject(request.error || new Error('Failed to clear database store.'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch {
    dbInitFailed = true;
  }
}

/**
 * Counts total saved simulation records.
 */
export async function countRecords(): Promise<number> {
  if (!isPersistentStorage()) {
    return inMemoryStore.size;
  }

  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.count();

        request.onsuccess = () => {
          resolve(request.result || 0);
        };

        request.onerror = () => {
          reject(request.error || new Error('Failed to count records in database.'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch {
    dbInitFailed = true;
    return inMemoryStore.size;
  }
}
