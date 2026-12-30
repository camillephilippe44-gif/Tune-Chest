/**
 * Ce que j'écris autour du nom d'un titre dans le Live, pour moi seul : dans la setlist, et en haut
 * de sa page. `live = { hl, hp }` pour tous les titres ; `{ hl, hp }` sur un titre réglé à
 * part, avec ses autres réglages (my-live.js).
 */
import { ALL_TITLES, changeLiveChoice, getLiveChoice } from "./live-choices.js";

export const IN_SETLIST = "hl";
export const ON_PAGE = "hp";

/** Ces lettres sont enregistrées. */
export const NUMBER = "n";
export const RHYTHM = "r";
export const TUNES = "d";
export const SINGER = "v";
export const ARTIST = "a";
export const KEYS = "k";
export const CAPOS = "c";
export const INSTRUMENTS = "i";
export const DURATION = "u";
export const CHAINED = "e";
export const PRESENTER = "w";
export const REMARK = "t";
export const REMINDER = "o";
export const NEXT = "s";

const COMMON = [
  ...[SINGER, ARTIST, KEYS, CAPOS, INSTRUMENTS, DURATION],
  ...[CHAINED, PRESENTER, REMARK, REMINDER],
];
export const HEAD_PARTS = {
  [IN_SETLIST]: [RHYTHM, TUNES, ...COMMON],
  [ON_PAGE]: [NUMBER, RHYTHM, ...COMMON, NEXT],
};
const HIDDEN_AT_FIRST = [KEYS, CAPOS, DURATION];
/** Tout est décoché : un champ vide serait oublié. */
const NOTHING = "-";

const getDefault = (place) =>
  getLiveChoice(ALL_TITLES)[place] ??
  HEAD_PARTS[place].filter((part) => !HIDDEN_AT_FIRST.includes(part)).join("");

/** `key` : le titre ; sans lui, le réglage de tous les titres. */
const getLetters = (place, key) => (key && getLiveChoice(key)[place]) || getDefault(place);
export const isInHead = (place, part, key) => getLetters(place, key).includes(part);

export function showInHead(place, part, isShown, key = ALL_TITLES) {
  const others = getLetters(place, key).replace(part, "").replace(NOTHING, "");
  changeLiveChoice(key, place, (isShown ? others + part : others) || NOTHING);
}

/** Ce titre a-t-il son propre en-tête ? */
export const hasOwnHead = (key) => [IN_SETLIST, ON_PAGE].some((place) => getLiveChoice(key)[place]);
export function forgetOwnHead(key) {
  for (const place of [IN_SETLIST, ON_PAGE]) changeLiveChoice(key, place, "");
}
