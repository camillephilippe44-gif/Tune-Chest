/**
 * Sets, morceaux et chansons d'un fichier de groupe : ajoutés au répertoire, sans rien remplacer.
 * `{ zs: sets, rt: morceaux, songs: chansons }`, voir repertoire/sets.js. Calcul pur, testé.
 */
import { normalizeTitle } from "../../core/tunes/titles.js";
import { copyData } from "../../shared/lists.js";

const LISTS = ["zs", "rt", "songs"];
const isRecord = (record) => Boolean(record?.id);

/** Listes du fichier ; `author` : mon pseudo, écrit sur ce qui est ajouté. */
export function readRepertoire(received, author) {
  const read = (name) =>
    (Array.isArray(received[name]) ? received[name] : [])
      .filter(isRecord)
      .map((record) => ({ ...copyData(record), ...(author && { by: author }) }));
  return Object.fromEntries(LISTS.map((name) => [name, read(name)]));
}

export const hasRepertoire = (received) => LISTS.some((name) => received[name]?.length);

/**
 * Un morceau ou une chanson que le groupe a déjà (même titre) n'est pas ajouté : les sets se servent
 * du sien. Rend le nombre d'ajouts.
 */
export function addRepertoire(band, received) {
  for (const name of LISTS) band[name] ??= [];
  const tunes = addNewTitles(band.rt, received.rt);
  const songs = addNewTitles(band.songs, received.songs);
  const known = new Set(band.zs.map(({ id }) => id));
  const sets = received.zs.filter(({ id }) => !known.has(id));
  for (const set of sets) {
    const items = (set.it || []).map((item) => linkItem(item, tunes.ids));
    band.zs.push({ ...set, it: items });
  }
  return sets.length + tunes.count + songs.count;
}

/** `ids` : numéro dans le fichier → numéro dans le groupe. */
function addNewTitles(list, received) {
  const byTitle = new Map(list.map(({ id, title }) => [normalizeTitle(title), id]));
  const ids = new Map();
  let count = 0;
  for (const record of received) {
    const title = normalizeTitle(record.title);
    if (!byTitle.has(title)) {
      list.push(record);
      byTitle.set(title, record.id);
      count += 1;
    }
    ids.set(record.id, byTitle.get(title));
  }
  return { ids, count };
}

/** Sans morceau correspondant, le set garde seulement le titre. */
function linkItem({ tid, ...item }, ids) {
  return ids.has(tid) ? { ...item, tid: ids.get(tid) } : item;
}
