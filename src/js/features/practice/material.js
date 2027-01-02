/** Ce qu'il y a à montrer et à écouter pour un titre. À relire : la synchro peut le remplacer. */
import { findTune, getBands } from "../../bridges/common.js";
import {
  findBandSet,
  getItemSet,
  getItemSong,
  getSongSettings,
  getSongParts,
  isGridFilled,
} from "../../bridges/practice.js";
import { hasFreeGrid, isFreeGridFavorite } from "../../shared/free-grids.js";
import { listSongLinks } from "../../shared/links.js";
import { findMySheet, getSuiteKey, getTuneKey } from "../../services/my-scores.js";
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

const BAND_SET = "z";
const SONG = "c";
const OWN_SET = "s";
const TUNE = "m";
const EMPTY = { set: null, song: null, tunes: [], links: [], attachments: null };

/** Où sont mes feuilles libres : avec la suite ou le morceau, dans toutes les setlists. */
function getSheetsKey(item) {
  if (item.k === OWN_SET && item.u) return getSuiteKey(item.u);
  if (item.k === TUNE && item.tid) return getTuneKey(item.tid);
  return getTitleKey(item);
}

/**
 * `{ set, setId, song, tunes, links, attachments, sheetsKey, ownTuneId }` : `set` d'un groupe, avec
 * `setId`, ou `song` ; `tunes` : morceaux ; `attachments` : clé des fichiers joints, sur cet
 * appareil ; `sheetsKey` : clé de mes feuilles libres ; `ownTuneId` : ce morceau est à moi, sa
 * grille aussi.
 */
export const readMaterial = (title) => ({
  ...findMaterial(title),
  sheetsKey: getSheetsKey(title.item),
});

function findMaterial({ item, setlist }) {
  if (item.k === SONG) {
    const song = getItemSong(item);
    if (!song) return EMPTY;
    return { ...EMPTY, song, links: listSongLinks(song), attachments: `g:${song.id}` };
  }
  if (item.k === BAND_SET) {
    const set = findBandSet(item.z);
    if (!set) return EMPTY;
    const { tunes, recordings: links } = set;
    return { ...EMPTY, set, setId: item.z, tunes, links, attachments: `z:${item.z}` };
  }
  const tunes = listOwnTunes(item, setlist);
  const isMine = item.k === TUNE && tunes[0] && findTune(item.tid) === tunes[0];
  const sound = item.k === TUNE && {
    links: listBandRecordings(item.tid),
    attachments: `t:${item.tid}`,
  };
  return { ...EMPTY, ...sound, tunes: tunes.map(addFreeGrid), ownTuneId: isMine ? item.tid : null };
}

/** Enregistrements des suites du groupe où l'on joue ce morceau, au nom de la suite. */
function listBandRecordings(tuneId) {
  return getBands()
    .flatMap(({ zs = [] }) => zs.map(({ id }) => findBandSet(id)))
    .filter((set) => set?.tunes.some(({ id }) => String(id) === String(tuneId)))
    .flatMap(({ name, recordings }) => recordings.map(({ u, n }) => ({ u, n: n || name })));
}

/** Morceaux d'une suite à moi, ou partagée avec la setlist. */
function listOwnTunes(item, setlist) {
  const ids = item.k === OWN_SET ? getItemSet(item)?.ids || [] : [item.tid];
  const shared = (setlist.sh && setlist.pool?.t) || {};
  return ids.map((id) => shared[String(id)] || findTune(id)).filter(Boolean);
}

/** Un de mes morceaux : sa grille libre si elle a l'étoile, ou s'il n'a pas de grille en mesures. */
const addFreeGrid = (tune) =>
  isFreeGridFavorite(tune) || (hasFreeGrid(tune) && !isGridFilled(tune.grid))
    ? { ...tune, sheet: tune.zg }
    : tune;

export const hasTuneGrid = ({ sheet, grid }) => Boolean(sheet) || isGridFilled(grid);

/** Mes capos : `[{ title, key, capo }]` ; vide si je n'en ai mis aucun. */
export function listCapos({ set, song }) {
  const capos = song ? [{ title: "", key: "", capo: getSongParts().getCapo(song) }] : set?.parts;
  return capos?.some(({ capo }) => capo) ? capos : [];
}

/**
 * Parties que l'on peut montrer pour le titre `key`, dans l'ordre de la page : les partitions, plus
 * longues, à la fin.
 */
export function listParts(material, key) {
  const { set, song, tunes, sheetsKey } = material;
  const { hasGrid, hasLyrics } = getSongSettings();
  const available = {
    [CAPO]: listCapos(material).length,
    [LYRICS]: song && hasLyrics(song),
    [GRID]: song ? hasGrid(song) : set?.sheet || tunes.some(hasTuneGrid),
    [SCORES]: song ? song.abc : tunes.some(({ abc }) => abc),
    [NOTES]: set || song,
    [FREE_SCORE]: findMySheet({ key, sheetsKey }, FREE_SCORE),
    [FREE_GRID]: findMySheet({ key, sheetsKey }, FREE_GRID),
  };
  return [CAPO, NOTES, LYRICS, FREE_SCORE, FREE_GRID, GRID, SCORES].filter(
    (part) => available[part],
  );
}
