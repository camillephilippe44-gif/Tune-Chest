/** Accès à une base IndexedDB qui ne contient qu'une armoire de fiches `{ id, … }`. */
const VERSION = 1;

/** Rend `run(mode, demande)` ; la base n'est ouverte qu'à la première demande. */
export function openStore(databaseName, storeName) {
  let opening = null;
  const open = () => (opening ??= openDatabase(databaseName, storeName));

  return async function run(mode, createRequest) {
    const database = await open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = createRequest(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      // L'erreur de la demande arrive avant celle de la transaction, encore vide à ce moment.
      transaction.onerror = () => reject(request.error || transaction.error);
      transaction.onabort = transaction.onerror;
    });
  };
}

function openDatabase(databaseName, storeName) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, VERSION);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
