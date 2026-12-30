/** Cherche un disque et une piste, pour dire d'où vient une version (js/features/catalog/source/). */
import { displayTitle, normalizeTitle } from "../../../bridges/common.js";
import { loadSessionId, loadSessionTunes } from "../tunes.js";
import { findTuneDiscs, getAlbumKey, groupTracks, loadAlbums } from "./albums.js";
import { listDistinctDiscs } from "./place-on-disc.js";

const MIN_LETTERS = 2;
const MAX_DISCS = 30;

/** Disques où ce morceau est joué : `[{ artist, title, number }]`. */
export async function listTuneDiscs(tune) {
  const sessionId = await loadSessionId(tune);
  return listDistinctDiscs((sessionId && (await findTuneDiscs(sessionId))) || []);
}

/** Disques dont l'artiste ou le titre contient tous les mots : `[{ artist, title }]`. */
export async function searchDiscs(text) {
  const words = normalizeTitle(text).split(" ").filter(Boolean);
  if (words.join("").length < MIN_LETTERS) return [];
  const { albums } = await loadAlbums();
  return [...albums.values()]
    .filter(({ artist, title }) => {
      const name = normalizeTitle(`${artist} ${title}`);
      return words.every((word) => name.includes(word));
    })
    .sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title))
    .slice(0, MAX_DISCS);
}

/** Pistes d'un disque : `[{ number, names }]` ; vide si on ne connaît pas ce disque. */
export async function listDiscTracks({ artist, title }) {
  const [{ albums }, sessionTunes] = await Promise.all([loadAlbums(), loadSessionTunes()]);
  const album = albums.get(getAlbumKey({ artist, title }));
  if (!album) return [];
  const getName = ({ tuneId, name }) =>
    displayTitle(sessionTunes.get(String(tuneId))?.title || name || "?");
  return [...groupTracks(album.tracks)]
    .filter(([number]) => number)
    .map(([number, tracks]) => ({ number: String(number), names: tracks.map(getName) }));
}

/** Clé pour ouvrir ce disque dans la discographie ; `null` s'il n'y est pas. */
export async function findDiscKey({ artist, title }) {
  const { albums } = await loadAlbums();
  const key = getAlbumKey({ artist, title });
  return albums.has(key) ? key : null;
}
