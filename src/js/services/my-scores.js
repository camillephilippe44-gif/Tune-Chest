/**
 * Mes feuilles libres sur un titre : une partition (`pl`), quelques notes pour me rappeler une nappe
 * ou un départ, et une grille (`gl`). Elles sont dans mes notes : à moi seul. Une suite et un morceau
 * gardent les leurs partout, quelle que soit la setlist.
 */
import { getCatalogue } from "./catalogue.js";
import { FREE_GRID, FREE_SCORE } from "./my-practice.js";
import { changeMySet, getMySet } from "./my-sets.js";

export const FIELDS = { [FREE_SCORE]: "pl", [FREE_GRID]: "gl" };

const SUITE = "suite/";
const TUNE = "tune/";
const SONG = "song/";
export const getSuiteKey = (uid) => SUITE + uid;
export const getTuneKey = (id) => TUNE + id;

/** `{ suite }`, `{ tune }` ou `{ song }`, avec son identifiant ; `{}` pour un set du groupe. */
export function readSheetKey(key) {
  if (key.startsWith(SUITE)) return { suite: key.slice(SUITE.length) };
  if (key.startsWith(TUNE)) return { tune: key.slice(TUNE.length) };
  if (key.startsWith(SONG)) return { song: key.slice(SONG.length) };
  return {};
}

/** `part` : `FREE_SCORE` ou `FREE_GRID`. `null` si je n'ai rien écrit. */
export function getMySheet(key, part) {
  const sheet = getMySet(key)[FIELDS[part]];
  return sheet?.e?.length ? sheet : null;
}
/** Objet où elle est rangée, créé si besoin ; à relire, la synchro peut le remplacer. */
export function getSheetHolder(key) {
  const catalogue = getCatalogue();
  catalogue.mySets ??= {};
  catalogue.mySets[key] ??= {};
  return catalogue.mySets[key];
}
export const removeMySheet = (key, part) => changeMySet(key, FIELDS[part], null);

/**
 * Feuille d'un titre de setlist ; `key` : sa clé (my-practice.js), `sheetsKey` : celle de sa suite
 * ou de son morceau. Avant la 6.44, elle était rangée avec l'élément de la setlist.
 */
export const findMySheet = ({ key, sheetsKey }, part) =>
  getMySheet(sheetsKey, part) || getMySheet(key, part);
/** Avant de l'écrire : une ancienne feuille passe de la setlist à la suite ou au morceau. */
export function moveOldSheet({ key, sheetsKey }, part) {
  const old = key !== sheetsKey && !getMySheet(sheetsKey, part) && getMySheet(key, part);
  if (!old) return;
  changeMySet(sheetsKey, FIELDS[part], old);
  removeMySheet(key, part);
}
