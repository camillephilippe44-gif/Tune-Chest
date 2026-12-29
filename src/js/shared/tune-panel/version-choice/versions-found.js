/**
 * Versions d'un morceau trouvées dans plusieurs sources, sans répétition. Calcul pur, testé par
 * tests/unit/versions-found.test.mjs.
 *
 * Version : `{ notes, tune: { abc, key… }, origins: [{ source, name }] }`.
 */
import { normalizeAbc } from "../../music/abc-text.js";

export const ALL = "all";
export const MINE = "mine";
export const SESSION = "session";
export const FRIENDS = "friends";
const ORDER = [MINE, SESSION, FRIENDS];

/** La version principale d'un morceau de catalogue, puis les autres. */
export const listTuneVersions = ({ alts = [], ...tune }, source, name) =>
  [tune, ...alts].filter(({ abc }) => abc).map((version) => ({ source, name, tune: version }));

/** `found` : `[{ source, name, tune }]`. Deux partitions identiques n'en font qu'une. */
export function groupVersions(found) {
  const byNotes = new Map();
  const inOrder = [...found].sort((a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source));
  for (const { source, name, tune } of inOrder) {
    const notes = normalizeAbc(tune.abc);
    const version = byNotes.get(notes) || { notes, tune, origins: [] };
    const isKnown = version.origins.some((one) => one.source === source && one.name === name);
    if (!isKnown) version.origins.push({ source, name });
    byNotes.set(notes, version);
  }
  return [...byNotes.values()];
}

export const filterVersions = (versions, source) =>
  source === ALL
    ? versions
    : versions.filter(({ origins }) => origins.some((origin) => origin.source === source));
