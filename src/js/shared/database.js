/** Base de l'appareil (IndexedDB) : morceaux à chercher, disques, sauvegardes automatiques. */

const NAME = "tunechest-db";
const VERSION = 3;
export const TUNES = "tunes";
export const DISCS = "rec";
export const SNAPSHOTS = "snap";
const STORES = [TUNES, DISCS, SNAPSHOTS];

let opening = null;

export function openDatabase() {
  opening ??= open().catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

function open() {
  const request = indexedDB.open(NAME, VERSION);
  request.onupgradeneeded = () => {
    const database = request.result;
    for (const name of STORES) {
      if (!database.objectStoreNames.contains(name)) {
        database.createObjectStore(name, { keyPath: "k" });
      }
    }
  };
  return waitFor(request);
}

const waitFor = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export async function readAll(storeName) {
  const database = await openDatabase();
  return waitFor(database.transaction(storeName).objectStore(storeName).getAll());
}

export async function readRecord(storeName, key) {
  const database = await openDatabase();
  return waitFor(database.transaction(storeName).objectStore(storeName).get(key));
}

/** Remplace en une seule fois les fiches que `isOld` désigne par `records`. */
export async function replaceRecords(storeName, records, isOld) {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  const finished = new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  const reading = store.openCursor();
  reading.onsuccess = () => {
    const cursor = reading.result;
    if (!cursor) {
      for (const record of records) store.put(record);
      return;
    }
    if (isOld(cursor.value)) cursor.delete();
    cursor.continue();
  };
  await finished;
}
