/** Ce qu'il y a à montrer et à écouter pour un titre. À relire : la synchro peut le remplacer. */
import { findTune } from "../../bridges/common.js";
import {
  findBandSet,
  getItemSet,
  getItemSong,
  getSongSettings,
  getSongParts,
  isGridFilled,
} from "../../bridges/practice.js";
import { listSongLinks } from "../../shared/links.js";
import { getMyScore } from "../../services/my-scores.js";
import { CAPO, FREE_SCORE, GRID, LYRICS, NOTES, SCORES } from "../../services/my-practice.js";

const BAND_SET = "z";
const SONG = "c";
const OWN_SET = "s";
const EMPTY = { set: null, song: null, tunes: [], links: [], attachments: null };

/**
 * `{ set, setId, song, tunes, links, attachments }` : `set` d'un groupe, avec `setId`, ou `song` ;
 * `tunes` : morceaux ; `attachments` : clé des fichiers joints, sur cet appareil.
 */
export function readMaterial({ item, setlist }) {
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
  return { ...EMPTY, tunes: listOwnTunes(item, setlist) };
}

/** Morceaux d'une suite à moi, ou partagée avec la setlist. */
function listOwnTunes(item, setlist) {
  const ids = item.k === OWN_SET ? getItemSet(item)?.ids || [] : [item.tid];
  const shared = (setlist.sh && setlist.pool?.t) || {};
  return ids.map((id) => shared[String(id)] || findTune(id)).filter(Boolean);
}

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
  const { set, song, tunes } = material;
  const { hasGrid, hasLyrics } = getSongSettings();
  const available = {
    [CAPO]: listCapos(material).length,
    [LYRICS]: song && hasLyrics(song),
    [GRID]: song ? hasGrid(song) : set?.sheet || tunes.some(hasTuneGrid),
    [SCORES]: song ? song.abc : tunes.some(({ abc }) => abc),
    [NOTES]: set || song,
    [FREE_SCORE]: getMyScore(key),
  };
  return [CAPO, NOTES, LYRICS, FREE_SCORE, GRID, SCORES].filter((part) => available[part]);
}
