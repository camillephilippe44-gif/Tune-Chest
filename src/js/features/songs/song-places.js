/**
 * Une chanson peut être chez soi et dans plusieurs groupes : la liste ne la montre qu'une fois, avec
 * les endroits où elle est. Chaque endroit garde sa version : rien n'est fusionné ni effacé.
 * Testé par tests/unit/songs.test.mjs.
 */
import { normalizeTitle } from "../../core/tunes/titles.js";

export const EVERYWHERE = "";
export const OWN = "own";

/** Endroits où chercher : `{ id, name, songs }`, les siennes d'abord. */
export const listPlaces = (ownSongs, bands) => [
  { id: OWN, name: "Mes chansons", songs: ownSongs },
  ...bands.map(({ id, name, songs }) => ({
    id: `band-${id}`,
    name: name || "",
    songs: songs || [],
  })),
];

/** Rend `[{ title, versions: [{ place, song }] }]` : une seule entrée par chanson, dans l'ordre. */
export function groupByTitle(places) {
  const entries = [];
  for (const place of places) {
    for (const song of place.songs) {
      const known = entries.find((entry) => isSameSong(entry, place, song));
      if (known) known.versions.push({ place, song });
      else entries.push({ title: song.title, versions: [{ place, song }] });
    }
  }
  return entries.sort((a, b) => a.title.localeCompare(b.title));
}

/** Deux chansons du même endroit restent séparées, comme deux artistes différents. */
function isSameSong({ versions }, place, song) {
  if (versions.some((version) => version.place === place)) return false;
  return versions.every((version) => {
    if (normalizeTitle(version.song.title) !== normalizeTitle(song.title)) return false;
    const artists = [version.song.sub, song.sub].map((artist) => normalizeTitle(artist || ""));
    return artists.includes("") || artists[0] === artists[1];
  });
}

/** Garde les chansons qui sont à cet endroit ; `EVERYWHERE` : toutes. */
export const filterByPlace = (entries, placeId) =>
  placeId === EVERYWHERE
    ? entries
    : entries.filter(({ versions }) => versions.some(({ place }) => place.id === placeId));

/** Version à montrer d'abord : celle de l'endroit choisi, sinon la sienne ou celle du premier groupe. */
export const chooseVersion = ({ versions }, placeId) =>
  versions.find(({ place }) => place.id === placeId) || versions[0];
