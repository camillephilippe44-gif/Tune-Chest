/** Ce qu'un titre a à montrer dans le Live, et ce que j'ai choisi d'en voir. */
import { getSongParts, listMaterialParts, readMaterial } from "../../bridges/live-view.js";
import { hasOwnParts, listLiveParts, SETS, SONGS } from "../../services/my-live.js";
import {
  CAPO,
  FREE_GRID,
  FREE_SCORE,
  getTitleKey,
  GRID,
  LYRICS,
  NOTES,
  SCORES,
} from "../../services/my-practice.js";
import { getMySet } from "../../services/my-sets.js";

const SONG = "c";
/** Ordre de la page : le plus court d'abord, les partitions, plus longues, à la fin. */
export const ORDER = [CAPO, NOTES, LYRICS, FREE_SCORE, FREE_GRID, GRID, SCORES];

const NAMES = {
  [SONGS]: {
    [CAPO]: "Capo et tonalité",
    [NOTES]: "Notes",
    [LYRICS]: "Paroles",
    [FREE_SCORE]: "Ma partition libre",
    [FREE_GRID]: "Ma grille libre",
    [GRID]: "Grille",
    [SCORES]: "Partition",
  },
  [SETS]: {
    [CAPO]: "Capos",
    [NOTES]: "Notes",
    [FREE_SCORE]: "Ma partition libre",
    [FREE_GRID]: "Ma grille libre",
    [GRID]: "Grille",
    [SCORES]: "Partitions",
  },
};
export const listNamedParts = (kind) => ORDER.filter((part) => NAMES[kind][part]);
export const getPartName = (kind, part) => NAMES[kind][part];

/** Notes du groupe, puis les miennes. */
export const listNotes = ({ set, song }, key) =>
  [set?.note, song?.notes, getMySet(key).nt].filter((text) => text?.trim());

/** `{ key, kind, material, available, shown }` ; à relire : la synchro peut changer le titre. */
export function readTitle(title) {
  const key = getTitleKey(title.item);
  const kind = title.item.k === SONG ? SONGS : SETS;
  const material = readMaterial(title);
  const available = listAvailable(material, key);
  return { key, kind, material, available, shown: listShown(material, key, kind, available) };
}

function listAvailable(material, key) {
  const found = listMaterialParts(material, key);
  const isAvailable = {
    [NOTES]: listNotes(material, key).length > 0,
    // Transposer sert aux paroles comme à la grille, même sans capo.
    ...(material.song && { [CAPO]: found.includes(LYRICS) || found.includes(GRID) }),
  };
  return ORDER.filter((part) => isAvailable[part] ?? found.includes(part));
}

/** « Accords » éteint au-dessus des paroles : la grille est cachée aussi, sauf si je l'ai cochée. */
function listShown({ song }, key, kind, available) {
  const shown = listLiveParts(key, kind, available);
  const areHidden = song && !hasOwnParts(key) && getSongParts().areChordsHidden(song);
  return areHidden && shown.includes(LYRICS) ? shown.filter((part) => part !== GRID) : shown;
}
