/**
 * Plusieurs paroles pour une chanson : le texte complet pour l'un, les chœurs pour l'autre.
 *
 * `song.lys` : `[{ id, n: nom, ltx, lfm, lst, lnk }]`, en plus des paroles principales, écrites dans
 * la chanson elle-même (`song.lyn` : leur nom). `song.lyd` : celles montrées à qui n'a pas choisi.
 * Mon choix, `mySets["song/" + id].ly`, est dans mon catalogue : il ne change rien pour les autres.
 */
import { createRandomId } from "../../shared/ids.js";
import { copyData } from "../../shared/lists.js";
import { changeMySet, getMySet } from "../../services/my-sets.js";

const MAIN = "main";
const COPIED = ["ltx", "lfm", "lst"];
const getChoiceId = (song) => `song/${song.id}`;

export const hasVersions = (song) => Boolean(song?.lys?.length);

/** `[{ id, name, isShown, isDefault }]`, les paroles principales d'abord ; leur nom peut manquer. */
export function listVersions(song) {
  const shownId = getShownId(song);
  const defaultId = findId(song, song.lyd) || MAIN;
  return [{ id: MAIN, n: song.lyn }, ...(song.lys || [])].map(({ id, n: name }) => ({
    id,
    name: name || "",
    isShown: id === shownId,
    isDefault: id === defaultId,
  }));
}

const findId = (song, id) =>
  id === MAIN || song.lys?.some((version) => version.id === id) ? id : null;
const getShownId = (song) =>
  findId(song, getMySet(getChoiceId(song)).ly) || findId(song, song.lyd) || MAIN;

/** Là où sont écrites les paroles que je vois : la chanson, ou l'une de ses autres paroles. */
export function getShownLyrics(song) {
  if (!hasVersions(song)) return song;
  const shownId = getShownId(song);
  return song.lys.find(({ id }) => id === shownId) || song;
}

export const hasLyrics = (song) => Boolean(getShownLyrics(song).ltx);

export const chooseVersion = (song, id) => changeMySet(getChoiceId(song), "ly", id);

/** Ajoute des paroles, vides ou copiées de celles que je vois, et me les montre. */
export function addVersion(song, name, { isCopy = false } = {}) {
  const source = getShownLyrics(song);
  const version = { id: createRandomId("v"), n: name };
  for (const field of isCopy ? COPIED : []) {
    if (source[field]) version[field] = copyData(source[field]);
  }
  song.lys = [...(song.lys || []), version];
  chooseVersion(song, version.id);
  return version;
}

export function renameVersion(song, id, name) {
  if (id === MAIN) song.lyn = name;
  else song.lys.find((version) => version.id === id).n = name;
}

export function setDefaultVersion(song, id) {
  if (id === MAIN) delete song.lyd;
  else song.lyd = id;
}

/** Les paroles principales restent toujours. */
export const canRemoveVersion = (id) => id !== MAIN;
export function removeVersion(song, id) {
  song.lys = song.lys.filter((version) => version.id !== id);
  if (!song.lys.length) delete song.lys;
  if (song.lyd === id) delete song.lyd;
  chooseVersion(song, "");
}
