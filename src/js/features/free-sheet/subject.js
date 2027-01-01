/**
 * À quoi appartient une feuille : un set du groupe ou un de ses morceaux (champ g), une chanson ou
 * un morceau (champ zg), ou moi seul, pour mes feuilles libres (services/my-scores.js). Dans un
 * groupe, chaque musicien a la sienne pour un set ou une chanson : js/shared/member-sheets.js.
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
import { removeEmptyFreeGrids } from "../../shared/free-grids.js";
import { convertCellGrid, findSong, hasCellGrid } from "../../bridges/sheet.js";
import {
  dropSheet,
  findSheetPlace,
  GROUP,
  isAuthor,
  pickSheet,
  SET_FIELD,
  SONG_FIELD,
} from "../../shared/member-sheets.js";

/** « pl: » ou « gl: », puis la clé du titre (services/my-scores.js) : une feuille à moi. */
const MY_SHEET = /^(pl|gl):(.*)$/s;
export const getSheetId = (key, part) => `${FIELDS[part]}:${key}`;

/** Sans compte, j'écris la première grille. */
export const getWriter = () => getMyId() || GROUP;

/**
 * `{ title, rhythm, keys, holder, field, song, parts, shared, owner, canWrite }`, ou `null`.
 * `id` : un set, un de ses morceaux (set/morceau), une chanson ou un morceau ;
 * `version` : numéro de la grille libre d'un morceau (`ownTune`) ;
 * `owner` : le musicien, dans un groupe ; `canWrite` : c'est la mienne, je peux la modifier ;
 * `parts` : les morceaux du set, avec mon capo sur chacun.
 * À relire à chaque fois : la synchro peut remplacer le set ou la chanson pendant l'écriture.
 */
export function findSubject({ id, owner, title: name, version = 0 }) {
  const [, field, titleKey] = MY_SHEET.exec(id) || [];
  if (field) return describeMySheet(titleKey, field, name);
  const shared = findShared(id);
  if (shared) return describeSharedSheet(shared, owner);
  const song = findSong(id);
  if (song) return { title: song.title, keys: [song.key], holder: song, field: "zg", song };
  const tune = findTune(id);
  if (!tune) return null;
  const { title, rhythm, key } = tune;
  const place = findTuneSheet(tune, version);
  return place && { title: displayTitle(title), rhythm, keys: [key], ownTune: tune, ...place };
}

/** La grille libre n° `version` d'un morceau (js/shared/free-grids.js) ; `null` si elle n'y est plus. */
function findTuneSheet(tune, version) {
  if (!version) return { holder: tune, field: "zg", version };
  const field = version - 1;
  return tune.zgo?.[field] ? { holder: tune.zgo, field, version } : null;
}

function describeSharedSheet(found, owner) {
  const { shared, commonField } = found;
  const place = findSheetPlace(shared, owner, commonField);
  const canWrite = canWriteSheet(found, owner);
  return place && { ...found, ...place, owner, canWrite };
}

/** Celles que j'ai écrites ; dans un groupe que je n'ai partagé avec personne, toutes. */
export const canWriteSheet = ({ shared, band }, owner) =>
  isAuthor(shared, owner, getWriter()) || !band.sh;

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

/**
 * Set du groupe, un de ses morceaux, ou une chanson du groupe. `shared` : l'objet qui porte les
 * grilles ; `commonField` : le champ de la première ; `choiceId` : où est noté mon choix.
 */
export function findShared(id) {
  const [setId, itemId] = String(id).split("/");
  for (const band of getBands()) {
    const set = band.zs?.find((other) => other.id === setId);
    if (set) {
      const found = itemId ? describeItem(band, set, itemId) : describeBandSet(band, set);
      return found && { ...found, band, commonField: SET_FIELD, choiceId: id };
    }
    const song = band.songs?.find((other) => other.id === id);
    if (song) return { ...describeSong(song), band };
  }
  return null;
}

const describeSong = (song) => ({
  title: song.title,
  keys: [song.key],
  song,
  shared: song,
  commonField: SONG_FIELD,
  choiceId: `song/${song.id}`,
});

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

/** Grille que je regarde dans un groupe : `{ owner, by, sheet }`, ou `null`. */
export function findShownSheet(id) {
  const found = findShared(id);
  if (!found) return null;
  const { shared, commonField: field, choiceId } = found;
  return pickSheet(shared, { wanted: getMySet(choiceId).gv, me: getWriter(), field });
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
export function removeSheet({ holder, field, song, shared, owner, commonField, mine, ownTune }) {
  if (ownTune) removeEmptyFreeGrids(ownTune);
  else if (mine) removeMySheet(mine.key, mine.part);
  else if (shared) dropSheet(shared, owner, commonField);
  else delete holder[field];
  if (song && (!shared || owner === GROUP)) delete song.grid;
}

/** Une chanson peut avoir une ancienne grille à cases : elle devient une feuille. */
export function convertOldGrid(subject) {
  const song = subject?.song;
  if (song && !song.zg?.e?.length && hasCellGrid(song)) song.zg = convertCellGrid(song.grid);
}

export { hasFreeGrid as hasFreeSheet } from "../../shared/free-grids.js";
