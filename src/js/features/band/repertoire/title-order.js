/**
 * Rangement des titres du groupe : par nom, par rythme ou par type. Calcul pur, testé par
 * tests/unit/band-titles.test.mjs. Un titre : `{ kind, title, rhythm }`.
 */
import { rankRhythm } from "../../../core/rhythms.js";
import { normalizeTitle } from "../../../core/tunes/titles.js";

export const SETS = "z";
export const TUNES = "m";
export const SONGS = "c";
/** Rythme inconnu. */
const UNKNOWN = "?";
const KIND_ORDER = [SETS, SONGS, TUNES];

/** Chaque groupe a un titre, sauf par nom. */
const ORDERS = {
  n: { getGroup: () => "" },
  r: { getGroup: ({ rhythm }) => rhythm, compare: compareRhythmGroups },
  t: { getGroup: ({ kind }) => kind, compare: compareKinds },
};
export const BY_NAME = "n";
export const isOrder = (order) => Object.hasOwn(ORDERS, order);

/** Titres triés, avec `{ group }` avant chaque groupe. */
export function sortTitles(titles, order) {
  const { getGroup, compare = () => 0 } = ORDERS[order];
  const sorted = titles
    .map((title) => ({ title, group: getGroup(title), name: normalizeTitle(title.title) }))
    .sort((a, b) => compare(a.group, b.group) || a.name.localeCompare(b.name));
  return sorted.flatMap(({ title, group }, index) =>
    group && group !== sorted[index - 1]?.group ? [{ group }, title] : [title],
  );
}

function compareKinds(a, b) {
  return KIND_ORDER.indexOf(a) - KIND_ORDER.indexOf(b);
}

/** Les rythmes, puis les chansons, puis ce qui n'a pas de rythme connu. */
export function compareRhythmGroups(a, b) {
  const rank = (group) => [SONGS, UNKNOWN].indexOf(group);
  return rank(a) - rank(b) || rankRhythm(a) - rankRhythm(b) || a.localeCompare(b);
}
