/**
 * Copies, sur l'appareil, des catalogues visibles des autres musiciens : seuls ceux qui ont changé
 * sont téléchargés à nouveau.
 */
import { openStore } from "./open-store.js";

const run = openStore("tunechest-catalogues-amis", "catalogues");

/** `[{ id, updatedAt, data }]` ; vide si l'appareil ne les donne pas. */
export async function readKeptCatalogues() {
  try {
    return (await run("readonly", (store) => store.getAll())) || [];
  } catch (error) {
    console.warn("Catalogues gardés illisibles", error);
    return [];
  }
}

/** Garde `changed`, et oublie ceux que la personne ne peut plus voir (`goneIds`). */
export async function keepCatalogues(changed, goneIds) {
  try {
    for (const catalogue of changed) await run("readwrite", (store) => store.put(catalogue));
    for (const id of goneIds) await run("readwrite", (store) => store.delete(id));
  } catch (error) {
    console.warn("Catalogues non gardés", error);
  }
}

export async function forgetKeptCatalogues() {
  try {
    await run("readwrite", (store) => store.clear());
  } catch (error) {
    console.warn("Catalogues non effacés", error);
  }
}
