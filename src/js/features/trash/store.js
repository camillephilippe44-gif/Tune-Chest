/** Corbeille enregistrée sur l'appareil. */
import { getCollection, getData, readStored, saveData, writeStored } from "../../bridges/common.js";
import { findDeleted, keepRecent, putBack } from "./entries.js";

const STORAGE_NAME = "_pbin";
const MAX_ENTRIES = 300;

export function getEntries() {
  const entries = readStored(STORAGE_NAME);
  return Array.isArray(entries) ? keepRecent(entries, Date.now()) : [];
}

const setEntries = (entries) => writeStored(STORAGE_NAME, entries.slice(-MAX_ENTRIES));

/** Garde ce qui a disparu du catalogue depuis `before`. Rend les numéros des entrées ajoutées. */
export function captureDeleted(before) {
  const added = findDeleted(before, getData()).map(({ collection, item }) => ({
    id: createId(),
    k: collection,
    at: Date.now(),
    it: item,
  }));
  if (added.length) setEntries([...getEntries(), ...added]);
  return added.map((entry) => entry.id);
}

/** Retire des entrées de la corbeille, sans les restaurer. */
export const forget = (ids) => setEntries(getEntries().filter((entry) => !ids.includes(entry.id)));

export const emptyTrash = () => setEntries([]);

/** Remet une entrée dans le catalogue. Rend l'élément restauré. */
export function restore(id) {
  const entry = getEntries().find((candidate) => candidate.id === id);
  if (!entry) return null;
  putBack(getCollection(entry.k), entry.it);
  forget([id]);
  saveData();
  return entry.it;
}

function createId() {
  const random = Math.random().toString(36).slice(2, 6);
  return `pb${Date.now().toString(36)}${random}`;
}
