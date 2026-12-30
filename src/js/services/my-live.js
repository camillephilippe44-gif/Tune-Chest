/**
 * Ce que je vois dans le Live, gardé sur cet appareil (live-choices.js) ; les autres membres ne le
 * voient pas. Pour chaque titre : `lv`, les parties montrées, `lg` et `ls`, les
 * morceaux de grille et de partition choisis (rien : tout). `live = { c, s }` : mon réglage
 * de départ, pour les chansons et pour les suites.
 */
import { ALL_TITLES, changeLiveChoice, getLiveChoice } from "./live-choices.js";
import { changeMySet, getMySet } from "./my-sets.js";
import { CAPO, FREE_GRID, FREE_SCORE, GRID, LYRICS, NOTES, SCORES } from "./my-practice.js";

export const SONGS = "c";
export const SETS = "s";
/** Tout est décoché : un champ vide serait oublié. */
const NOTHING = "-";
const USUAL = {
  [SONGS]: CAPO + LYRICS + FREE_SCORE + FREE_GRID + GRID,
  [SETS]: CAPO + NOTES + FREE_SCORE + FREE_GRID + GRID,
};
const MUSIC = LYRICS + GRID + FREE_SCORE + FREE_GRID + SCORES;
/** Montrées à la place, si le titre n'a rien de ce que je veux voir. */
const REPLACEMENTS = LYRICS + GRID + FREE_SCORE + FREE_GRID;

/** Écrit dans un choix fait depuis que la grille libre existe ; avant, elle est montrée. */
const KNOWS_FREE_GRID = "+";

const toggle = (letters, part, isShown) => {
  const others = letters.replace(part, "").replace(NOTHING, "").replace(KNOWS_FREE_GRID, "");
  return (isShown ? others + part : others || NOTHING) + KNOWS_FREE_GRID;
};
const read = (saved) => (saved && !saved.includes(KNOWS_FREE_GRID) ? saved + FREE_GRID : saved);

const getDefault = (kind) => read(getLiveChoice(ALL_TITLES)[kind]) || USUAL[kind];
export const isShownByDefault = (kind, part) => getDefault(kind).includes(part);
export const showByDefault = (kind, part, isShown) =>
  changeLiveChoice(ALL_TITLES, kind, toggle(getDefault(kind), part, isShown));

/** Ce titre a-t-il son propre réglage ? */
export const hasOwnParts = (key) => Boolean(getLiveChoice(key).lv);
export const forgetOwnParts = (key) => changeLiveChoice(key, "lv", "");
const getParts = (key, kind) => read(getLiveChoice(key).lv) || getDefault(kind);
export const isPartInLive = (key, kind, part) => getParts(key, kind).includes(part);
export const showInLive = (key, kind, part, isShown) =>
  changeLiveChoice(key, "lv", toggle(getParts(key, kind), part, isShown));

/**
 * Parties à montrer, parmi `available`. Si mon réglage de départ ne laisse aucune musique sur ce
 * titre (paroles voulues, mais il n'a qu'une grille), on montre ce qu'il a.
 */
export function listLiveParts(key, kind, available) {
  const shown = available.filter((part) => isPartInLive(key, kind, part));
  if (hasOwnParts(key) || shown.some((part) => MUSIC.includes(part))) return shown;
  return available.filter((part) => shown.includes(part) || REPLACEMENTS.includes(part));
}

const PIECE_FIELDS = { [GRID]: "lg", [SCORES]: "ls" };
/** Morceaux choisis de la grille ou des partitions ; vide : tout. */
export const getPieces = (key, part) => getLiveChoice(key)[PIECE_FIELDS[part]] || [];
export const choosePieces = (key, part, ids) =>
  changeLiveChoice(key, PIECE_FIELDS[part], ids.length ? ids : null);

/** Titres de la setlist que je n'ouvre pas dans le Live, avec mes rappels sur eux : `hd`. */
const getItemKey = (uid) => `item/${uid}`;
export const isOpenedInLive = (uid) => !(uid && getMySet(getItemKey(uid)).hd);
export const openInLive = (uid, isOpened) => changeMySet(getItemKey(uid), "hd", isOpened ? 0 : 1);
