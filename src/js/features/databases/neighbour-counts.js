/** Morceaux joués à la suite d'un autre sur les disques. Calcul pur. */
import { getAlbumKey } from "./discs/albums.js";

/** Morceaux des mêmes pistes : numéro → `{ count, name }`. */
export function countNeighbours(sessionId, discs, albums) {
  const counts = new Map();
  const seen = new Set();
  for (const { artist, title, number } of discs) {
    const place = JSON.stringify([artist, title, number]);
    if (!number || seen.has(place)) continue;
    seen.add(place);
    const album = albums.get(getAlbumKey({ artist, title }));
    for (const track of album?.tracks || []) {
      const tuneId = String(track.tuneId);
      const isLinked = !tuneId.startsWith("n:");
      if (track.number !== number || tuneId === String(sessionId) || !isLinked) continue;
      const { count = 0, name } = counts.get(tuneId) || {};
      counts.set(tuneId, { count: count + 1, name: name || track.name });
    }
  }
  return counts;
}
