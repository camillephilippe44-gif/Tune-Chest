/** À quoi appartient une feuille : un set du groupe (`g`), une chanson ou un morceau (`zg`). */
import { getMyCapo } from "../../services/my-sets.js";
import { displayTitle, findTune, getBands, getBandSetName } from "../../bridges/common.js";
import { getBandSetRhythm, listBandSetKeys } from "../../bridges/band.js";
import { convertCellGrid, findSong, hasCellGrid } from "../../bridges/sheet.js";

/**
 * `{ title, rhythm, keys, holder, field, song, capo }`, ou `null`.
 * À relire à chaque fois : la synchro peut remplacer le set ou la chanson pendant l'écriture.
 */
export function findSubject(id) {
  for (const band of getBands()) {
    const set = band.zs?.find((other) => other.id === id);
    if (set) return describeBandSet(band, set);
  }
  const song = findSong(id);
  if (song) return { title: song.title, keys: [song.key], holder: song, field: "zg", song };
  const tune = findTune(id);
  if (!tune) return null;
  const { title, rhythm, key } = tune;
  return { title: displayTitle(title), rhythm, keys: [key], holder: tune, field: "zg" };
}

const describeBandSet = (band, set) => ({
  title: getBandSetName(band, set),
  rhythm: getBandSetRhythm(band, set),
  keys: listBandSetKeys(band, set),
  holder: set,
  field: "g",
  capo: getMyCapo(set.id),
});

/** La feuille ; créée vide si besoin. */
export function getSheet({ holder, field }) {
  if (!Array.isArray(holder[field]?.e)) holder[field] = { ...holder[field], e: [] };
  return holder[field];
}

export function setSheet({ holder, field }, sheet) {
  holder[field] = sheet;
}

/** Une feuille vide n'est pas gardée. */
export function removeSheet({ holder, field, song }) {
  delete holder[field];
  if (song) delete song.grid;
}

/** Une chanson peut avoir une ancienne grille à cases : elle devient une feuille. */
export function convertOldGrid({ song }) {
  if (song && !song.zg?.e?.length && hasCellGrid(song)) song.zg = convertCellGrid(song.grid);
}

export const hasFreeSheet = (tune) => Boolean(tune?.zg?.e?.length);
