/** Trouve le nom qui convient le mieux à une position. */
import { getOpenStrings } from "./instruments.js";
import { nameNote, wrapNote } from "./notes.js";
import { CHORD_TYPES } from "./types.js";

/** Nom des notes ajoutées à un type connu : C(#11). */
const ADDED_NAMES = {
  1: "b9",
  2: "9",
  3: "#9",
  5: "11",
  6: "#11",
  8: "b13",
  9: "13",
  10: "7",
  11: "maj7",
};
const isThird = (interval) => interval === 3 || interval === 4;
/** Au-delà, un type est trop rare pour servir de base à un nom approché. */
const MAX_BASE_COMPLEXITY = 3.5;

/** Rend un texte vide si aucune corde ne sonne. */
export function nameChord(frets, instrument, accidental) {
  const chord = findBestName(frets, instrument);
  if (!chord) return "";
  const bass = chord.bass === chord.root ? "" : `/${nameNote(chord.bass, accidental)}`;
  return nameNote(chord.root, accidental) + chord.type + bass;
}

function findBestName(frets, instrument) {
  const openStrings = getOpenStrings(instrument);
  const sounding = frets
    .map((fret, string) => (fret < 0 ? null : openStrings[string] + fret))
    .filter((pitch) => pitch !== null);
  if (!sounding.length) return null;
  const notes = [...new Set(sounding.map((pitch) => pitch % 12))];
  const bass = Math.min(...sounding) % 12;
  if (notes.length === 1) return { root: bass, type: "", bass };
  /** Sur 4 cordes, la note la plus grave ne dit rien de la basse : c'est souvent un renversement. */
  const hasFourStrings = openStrings.length === 4;
  const roots = [bass, ...notes.filter((note) => note !== bass)];
  const context = { notes, bass, hasFourStrings, roots };
  const best = findExactType(context) || findNearestType(context);
  if (!best) return { root: bass, type: "?", bass };
  return { ...best, bass: hasFourStrings ? best.root : bass };
}

/** Essaie chaque note comme fondamentale, avec chaque type ; garde le score le plus petit. */
function findLowestScore({ notes, roots }, scoreType) {
  let best = null;
  for (const root of roots) {
    const intervals = new Set(notes.map((note) => wrapNote(note - root)));
    for (const type of CHORD_TYPES) {
      const candidate = scoreType(type, intervals, root);
      if (candidate && (!best || candidate.score < best.score)) best = { ...candidate, root };
    }
  }
  return best;
}

function findExactType(context) {
  const { bass, hasFourStrings } = context;
  return findLowestScore(context, (type, played, root) => {
    if (![...played].every((interval) => type.intervals.includes(interval))) return null;
    const missing = type.intervals.filter((interval) => !played.has(interval));
    if (!missing.every((interval) => type.optional.includes(interval))) return null;
    // Une seule note ne suffit pas à nommer un accord étendu : il faut aussi celle qui le caractérise.
    if (missing.length && type.intervals.length - missing.length < 2) return null;
    let score = type.complexity + missing.length * 1.6;
    if (root !== bass) score += hasFourStrings ? 0.4 : 3.2;
    return { score, type: type.id };
  });
}

/** Aucun type exact : le plus proche, avec les notes ajoutées ou la tierce absente. */
function findNearestType(context) {
  const { bass } = context;
  return findLowestScore(context, (type, played, root) => {
    if (type.complexity > MAX_BASE_COMPLEXITY || type.id === "5") return null;
    const missing = type.intervals.filter(
      (interval) => !played.has(interval) && !type.optional.includes(interval),
    );
    const added = [...played].filter((interval) => !type.intervals.includes(interval));
    if (missing.length > 1 || added.length > 2 || !missing.every(isThird)) return null;
    const score =
      type.complexity + added.length * 1.5 + missing.length * 2 + (root === bass ? 0 : 4);
    const changes = added.sort((a, b) => a - b).map((interval) => ADDED_NAMES[interval]);
    if (missing.length) changes.push("no3");
    return { score, type: `${type.id}(${changes.join(",")})` };
  });
}
