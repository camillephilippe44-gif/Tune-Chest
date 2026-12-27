/**
 * Corbeille enregistrée sur l'appareil, dans une base à part : elle marche encore quand la place
 * réservée aux réglages et au catalogue est pleine.
 */
import {
  getCollection,
  getData,
  notify,
  readStored,
  saveData,
  writeStored,
} from "../../bridges/common.js";
import { openStore } from "../../services/open-store.js";
import { findDeleted, keepRecent, listMissing, putBack } from "./entries.js";

const run = openStore("tunechest-corbeille", "entries");
/** Ancien emplacement, jusqu'à la 6.21. */
const OLD_STORAGE_NAME = "_pbin";

/** Ce que l'on peut encore remettre dans le catalogue. */
export async function getEntries() {
  await moveOldEntries();
  const entries = await run("readonly", (store) => store.getAll());
  const now = Date.now();
  const recent = new Set(keepRecent(entries, now));
  await forget(entries.filter((entry) => !recent.has(entry)).map(({ id }) => id));
  return listMissing(entries, getData(), now);
}

async function moveOldEntries() {
  const entries = readStored(OLD_STORAGE_NAME);
  if (!Array.isArray(entries) || !entries.length) return;
  await addEntries(entries);
  writeStored(OLD_STORAGE_NAME, []);
}

/**
 * Garde ce qui a disparu du catalogue depuis `before`. Rend les numéros des entrées ajoutées.
 * Ce qui a disparu est relevé tout de suite, avant la première attente.
 */
export async function captureDeleted(before) {
  const added = findDeleted(before, getData()).map(({ collection, item }) => ({
    id: createId(),
    k: collection,
    at: Date.now(),
    it: item,
  }));
  try {
    await addEntries(added);
  } catch (error) {
    console.warn("Corbeille", error);
    notify(
      "La corbeille n’a pas pu garder cet élément : touche « Annuler » si tu veux le remettre.",
    );
    return [];
  }
  return added.map(({ id }) => id);
}

const addEntries = (entries) => changeAll(entries, (store, entry) => store.put(entry));

/** Retire des entrées de la corbeille, sans les restaurer. */
export const forget = (ids) => changeAll(ids, (store, id) => store.delete(id));

export const emptyTrash = () => run("readwrite", (store) => store.clear());

/** Tout dans une seule transaction : tout est fait, ou rien. */
async function changeAll(items, change) {
  if (!items.length) return;
  await run("readwrite", (store) => items.map((item) => change(store, item)).pop());
}

/** Remet une entrée dans le catalogue. Rend l'élément restauré. */
export async function restore(id) {
  const entry = await run("readonly", (store) => store.get(id));
  if (!entry) return null;
  putBack(getCollection(entry.k), entry.it);
  saveData();
  await forget([id]);
  return entry.it;
}

function createId() {
  const random = Math.random().toString(36).slice(2, 6);
  return `pb${Date.now().toString(36)}${random}`;
}
