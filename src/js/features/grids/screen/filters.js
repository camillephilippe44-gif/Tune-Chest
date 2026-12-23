/** Morceaux montrés dans l'onglet « Grilles », et leur rangement. Aucun accès à l'écran. */
import { listGrids } from "../model/tune-grids.js";

export const MINE = "me";
export const UNKNOWN = "?";

const matchesAuthor = (tune, author) =>
  listGrids(tune).some((grid) => (author === MINE ? !grid.from : grid.from));

/** `normalize` : met un texte en minuscules, sans accents. */
export function filterTunes(tunes, { text, rhythm, key, author }, normalize) {
  const wanted = normalize(text);
  return tunes.filter(
    (tune) =>
      (!wanted || normalize(tune.title).includes(wanted)) &&
      (!rhythm || tune.rhythm === rhythm) &&
      (!key || tune.key === key) &&
      (!author || matchesAuthor(tune, author)),
  );
}

export const sortByTitle = (tunes) => [...tunes].sort((a, b) => a.title.localeCompare(b.title));

/** `property` : `rhythm` ou `key`. Rend `[{ name, tunes }]`, dans l'ordre de `compare`. */
export function groupTunes(tunes, property, compare) {
  const groups = new Map();
  for (const tune of tunes) {
    const name = tune[property] || UNKNOWN;
    groups.set(name, [...(groups.get(name) || []), tune]);
  }
  return [...groups]
    .map(([name, members]) => ({ name, tunes: sortByTitle(members) }))
    .sort((a, b) => compare(a.name, b.name));
}

export const listValues = (tunes, property, compare) =>
  [...new Set(tunes.map((tune) => tune[property]))].sort(compare);
