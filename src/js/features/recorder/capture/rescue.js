/**
 * Copie de secours : le son est écrit sur l'appareil au fur et à mesure. Si l'iPhone ferme l'appli
 * pendant un enregistrement, ce qui a été capté est retrouvé à l'ouverture suivante.
 */
import { openStore } from "../../../services/open-store.js";
import { isAbandoned, joinPieces } from "./rescue-pieces.js";

const run = openStore("tunechest-dic-secours", "morceaux");
const SAVE_EVERY_MS = 5000;
/** Enregistrements faits depuis l'ouverture de cette page : ils ne sont pas interrompus. */
const ownRecordings = new Set();

/** Rend `{ add(octets), save(), clear() }`. `describe()` : durée captée et nom, à l'instant. */
export function createRescueCopy(id, describe) {
  ownRecordings.add(id);
  let waiting = [];
  let count = 0;
  let isCleared = false;
  let lastWrite = Promise.resolve();

  function save() {
    if (!waiting.length || isCleared) return;
    const bytes = new Blob(waiting);
    waiting = [];
    const order = count++;
    lastWrite = lastWrite
      .then(async () => {
        const buffer = await bytes.arrayBuffer();
        const piece = { recording: id, order, bytes: buffer, savedAt: Date.now(), ...describe() };
        await run("readwrite", (store) => store.put({ id: `${id}-${order}`, ...piece }));
      })
      .catch((error) => console.warn("Copie de secours", error));
  }
  const timer = setInterval(save, SAVE_EVERY_MS);

  return {
    add: (bytes) => waiting.push(bytes),
    save,
    async clear() {
      isCleared = true;
      clearInterval(timer);
      await lastWrite;
      for (let order = 0; order < count; order++) await removePiece(`${id}-${order}`);
    },
  };
}

const removePiece = (id) =>
  run("readwrite", (store) => store.delete(id)).catch((error) =>
    console.warn("Copie de secours non effacée", error),
  );

/**
 * Enregistrements interrompus, prêts à être gardés. Un enregistrement encore en cours dans un autre
 * onglet n'en fait pas partie.
 */
export async function findInterruptedRecordings() {
  const pieces = (await run("readonly", (store) => store.getAll())) || [];
  return joinPieces(pieces).filter(
    (one) => !ownRecordings.has(one.id) && isAbandoned(one, Date.now()),
  );
}

export async function forgetInterruptedRecording({ pieceIds }) {
  for (const id of pieceIds) await removePiece(id);
}
