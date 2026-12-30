/**
 * À quoi appartient une feuille : un set du groupe ou un de ses morceaux (champ g), une chanson ou
 * un morceau (champ zg), ou moi seul, pour mes feuilles libres (services/my-scores.js). Pour un set,
 * chaque musicien a la sienne : js/shared/member-sheets.js.
 */
import { FREE_GRID, FREE_SCORE } from "../../services/my-practice.js";
import { FIELDS, getSheetHolder, readSheetKey, removeMySheet } from "../../services/my-scores.js";
import { getMySet } from "../../services/my-sets.js";
import {
  displayTitle,
  findTune,
  getBands,
  getBandSetName,
  getMyId,
  getSets,
} from "../../bridges/common.js";
import { describeBandSetItem, getBandSetRhythm, listBandSetParts } from "../../bridges/band.js";
import { convertCellGrid, findSong, hasCellGrid } from "../../bridges/sheet.js";
import {
  canWriteSheet,
  dropSheet,
  findSheetHolder,
  GROUP,
  pickSheet,
} from "../../shared/member-sheets.js";

/** « pl: » ou « gl: », puis la clé du titre (services/my-scores.js) : une feuille à moi. */
const MY_SHEET = /^(pl|gl):(.*)$/s;
export const getSheetId = (key, part) => `${FIELDS[part]}:${key}`;

/** Sans compte, j'écris la grille du groupe. */
export const getWriter = () => getMyId() || GROUP;

/**
 * `{ title, rhythm, keys, holder, field, song, parts, shared, owner, canWrite }`, ou `null`.
 * `id` : un set, un de ses morceaux (set/morceau), une chanson ou un morceau ;
 * `owner` : le musicien, pour un set ; `parts` : les morceaux du set, avec mon capo sur chacun.
 * À relire à chaque fois : la synchro peut remplacer le set ou la chanson pendant l'écriture.
 */
export function findSubject({ id, owner, title: name }) {
  const [, field, titleKey] = MY_SHEET.exec(id) || [];
  if (field) return describeMySheet(titleKey, field, name);
  const shared = findShared(id);
  if (shared) {
    const holder = findSheetHolder(shared.shared, owner);
    return holder && { ...shared, holder, field: "g", owner, canWrite: canWrite(owner) };
  }
  const song = findSong(id);
  if (song) return { title: song.title, keys: [song.key], holder: song, field: "zg", song };
  const tune = findTune(id);
  if (!tune) return null;
  const { title, rhythm, key } = tune;
  return { title: displayTitle(title), rhythm, keys: [key], holder: tune, field: "zg" };
}

/**
 * `mine` : `{ key, part }` ; `scoreKey` : c'est une partition libre, écrite dans les tonalités
 * entendues.
 */
function describeMySheet(key, field, name) {
  const isScore = field === FIELDS[FREE_SCORE];
  const { title, rhythm, keys } = findTitle(key);
  return {
    title: title || name || "",
    rhythm,
    keys,
    holder: getSheetHolder(key),
    field,
    mine: { key, part: isScore ? FREE_SCORE : FREE_GRID },
    scoreKey: isScore ? key : undefined,
  };
}

function findTitle(key) {
  const { suite, tune: tuneId, song: songId } = readSheetKey(key);
  const song = songId && findSong(songId);
  if (song) return { title: song.title, keys: [song.key] };
  const tune = tuneId && findTune(tuneId);
  if (tune) return { title: displayTitle(tune.title), rhythm: tune.rhythm, keys: [tune.key] };
  const set = suite && getSets().find(({ uid }) => uid === suite);
  const tunes = set ? set.ids.map(findTune).filter(Boolean) : [];
  if (tunes.length) return { rhythm: tunes[0].rhythm, keys: tunes.map((other) => other.key) };
  return findShared(key) || { keys: [] };
}

const canWrite = (owner) => canWriteSheet(owner, getWriter());

/** Set du groupe, ou un de ses morceaux ; `shared` : l'objet qui porte les grilles. */
export function findShared(id) {
  const [setId, itemId] = String(id).split("/");
  for (const band of getBands()) {
    const set = band.zs?.find((other) => other.id === setId);
    if (set) return itemId ? describeItem(band, set, itemId) : describeBandSet(band, set);
  }
  return null;
}

const describeBandSet = (band, set) => ({
  title: getBandSetName(band, set),
  rhythm: getBandSetRhythm(band, set),
  ...describeParts(listBandSetParts(band, set)),
  shared: set,
});

const describeParts = (parts) => ({ parts, keys: parts.map(({ heardKey }) => heardKey) });

function describeItem(band, set, itemId) {
  const entry = describeBandSetItem(band, set, itemId);
  if (!entry) return null;
  const { title, rhythm, item, tune } = entry;
  const parts = listBandSetParts(band, set).filter(({ id }) => id === itemId);
  return { title, rhythm, ...describeParts(parts), shared: item, tune };
}

/** Grille que je regarde sur un set : `{ owner, by, sheet, canWrite }`, ou `null`. */
export function findShownSheet(id) {
  const found = findShared(id);
  const shown = found && pickSheet(found.shared, { wanted: getMySet(id).gv, me: getWriter() });
  return shown && { ...shown, canWrite: canWrite(shown.owner) };
}

/** La feuille ; créée vide si besoin. */
export function getSheet({ holder, field }) {
  if (!Array.isArray(holder[field]?.e)) holder[field] = { ...holder[field], e: [] };
  return holder[field];
}

export function setSheet({ holder, field }, sheet) {
  holder[field] = sheet;
}

/** Une feuille vide n'est pas gardée. */
export function removeSheet({ holder, field, song, shared, owner, mine }) {
  if (mine) removeMySheet(mine.key, mine.part);
  else if (shared) dropSheet(shared, owner);
  else delete holder[field];
  if (song) delete song.grid;
}

/** Une chanson peut avoir une ancienne grille à cases : elle devient une feuille. */
export function convertOldGrid({ song }) {
  if (song && !song.zg?.e?.length && hasCellGrid(song)) song.zg = convertCellGrid(song.grid);
}

export const hasFreeSheet = (tune) => Boolean(tune?.zg?.e?.length);
