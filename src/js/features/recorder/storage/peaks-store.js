/**
 * Formes d'onde déjà calculées : `{ id, dur, peaks, loudness }`. Elles ont leur propre base, pour
 * qu'écouter un enregistrement ne réécrive jamais sa fiche ni son fichier son.
 */
import { openStore } from "../../../services/open-store.js";

const run = openStore("tunechest-dic-traces", "traces");

/** Rien si la durée a changé : l'enregistrement a été rogné depuis. */
export async function findPeaks({ id, dur }) {
  const stored = await run("readonly", (store) => store.get(id));
  return stored?.dur === dur ? stored : null;
}
export const keepPeaks = ({ id, dur }, { peaks, loudness }) =>
  run("readwrite", (store) => store.put({ id, dur, peaks, loudness }));
export const forgetPeaks = (id) => run("readwrite", (store) => store.delete(id));
