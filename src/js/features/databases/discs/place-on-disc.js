/** Place d'un morceau sur un disque : sa piste, et les morceaux qui s'y enchaînent. */
import { sortTracks } from "./albums.js";

/**
 * `tracks` : pistes du disque, voir loadAlbums. Rend `{ names, rank, isOrdered }`, ou `null` si le
 * morceau est seul sur sa piste. `rank` : sa place, à partir de 1. `getName(piste)` rend un titre.
 */
export function findPlace(tracks, tuneId, number, getName) {
  if (!number) return null;
  const medley = sortTracks(tracks.filter((track) => track.number === number));
  const index = medley.findIndex((track) => String(track.tuneId) === String(tuneId));
  if (index < 0 || medley.length < 2) return null;
  return {
    names: medley.map((track) => getName(track) || "?"),
    rank: index + 1,
    isOrdered: medley.every(({ position }) => position > 0),
  };
}

/** Une seule ligne par piste : The Session répète parfois la même. */
export function listDistinctDiscs(discs) {
  const known = new Set();
  return discs
    .filter(({ artist, title, number }) => {
      const key = JSON.stringify([artist, title, number]);
      return !known.has(key) && known.add(key);
    })
    .sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
}
