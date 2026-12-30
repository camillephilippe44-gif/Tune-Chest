/**
 * Mes réglages dans « Réviser », pour chaque set et chaque chanson, gardés avec mes autres notes
 * (services/my-sets.js) : `rv` les parties masquées, `ks` ce que je sais, `ra` l'enregistrement
 * choisi. Les autres membres du groupe ne les voient pas.
 */
import { changeMySet, getMySet } from "./my-sets.js";

/** Parties d'une page ; ces lettres sont enregistrées. */
export const SCORES = "s";
export const GRID = "g";
export const LYRICS = "p";
export const NOTES = "n";
export const CAPO = "c";
/** Ma partition libre (services/my-scores.js). */
export const FREE_SCORE = "f";
/** Ma grille libre, au même endroit. */
export const FREE_GRID = "a";

export const KNOWN = "ok";
export const TO_REVIEW = "re";

const BAND_SET = "z";
const SONG = "c";

/** Un titre garde ses réglages d'une setlist à l'autre ; `item` : élément d'une setlist. */
export function getTitleKey({ k: kind, z: setId, sid, uid, u, tid }) {
  if (kind === BAND_SET) return setId;
  if (kind === SONG) return `song/${sid}`;
  return `item/${uid || u || tid}`;
}

const getHidden = (key) => getMySet(key).rv || "";
export const isPartShown = (key, part) => !getHidden(key).includes(part);
export function showPart(key, part, isShown) {
  const others = getHidden(key).replace(part, "");
  changeMySet(key, "rv", isShown ? others : others + part);
}
/** Donne à d'autres titres le même affichage qu'à celui-ci. */
export function copyShownParts(key, otherKeys) {
  for (const other of otherKeys) changeMySet(other, "rv", getHidden(key));
}

/** `KNOWN`, `TO_REVIEW`, ou un texte vide. */
export const getMark = (key) => getMySet(key).ks || "";
/** La même marque, touchée une deuxième fois, s'enlève. */
export const toggleMark = (key, mark) => changeMySet(key, "ks", getMark(key) === mark ? "" : mark);

export const getChosenRecording = (key) => getMySet(key).ra || "";
export const chooseRecording = (key, id) => changeMySet(key, "ra", id);
