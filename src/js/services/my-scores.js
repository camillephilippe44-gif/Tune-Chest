/**
 * Ma partition libre sur un titre : quelques notes pour me rappeler une nappe ou un départ. C'est une
 * feuille comme celle d'une grille libre, dans le champ `pl` de mes notes : elle est à moi seul.
 */
import { getCatalogue } from "./catalogue.js";
import { changeMySet, getMySet } from "./my-sets.js";

export const FIELD = "pl";
/** `key` : clé du titre (my-practice.js). `null` si je n'ai rien écrit. */
export function getMyScore(key) {
  const sheet = getMySet(key)[FIELD];
  return sheet?.e?.length ? sheet : null;
}
/** Objet où elle est rangée, créé si besoin ; à relire, la synchro peut le remplacer. */
export function getScoreHolder(key) {
  const catalogue = getCatalogue();
  catalogue.mySets ??= {};
  catalogue.mySets[key] ??= {};
  return catalogue.mySets[key];
}
export const removeMyScore = (key) => changeMySet(key, FIELD, null);
