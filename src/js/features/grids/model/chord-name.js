/** Noms d'accords : fondamentale, type (« m7 », « sus4 »…) et basse. */
import {
  readChordTiming,
  renameChord,
  SAME_CHORD,
  SILENCE,
  stripChordTiming,
  writeChordTiming,
} from "../../../shared/chord-timing.js";

const NAME = /^([A-G][#b]?)([^/]*)(?:\/(.+))?$/;

/** `{ root, type, bass }`, ou `null` si ce n'est pas un accord. */
export function splitName(name) {
  const match = NAME.exec(name);
  return match && { root: match[1], type: match[2], bass: match[3] || "" };
}
export const joinName = ({ root, type, bass }) => root + type + (bass ? `/${bass}` : "");

export const changeType = (chord, type) =>
  renameChord(chord, (name) => joinName({ ...splitName(name), type }));
export const changeBass = (chord, bass) =>
  renameChord(chord, (name) => joinName({ ...splitName(name), bass }));
export const getType = (chord) => splitName(stripChordTiming(chord))?.type;

// Niveau d'affichage : `s` fondamentale et mineur ; `n` avec septièmes et basses ; `e` tout.
export const SIMPLE = "s";
export const NORMAL = "n";
export const FULL = "e";

/** `parse` rend les intervalles de l'accord : `{ intervals: [0, 4, 7] }`. */
export function simplifyChord(chord, level, parse) {
  if (level === FULL) return chord;
  const { name, eighths, beats, color } = readChordTiming(chord);
  if (!name || name === SAME_CHORD || name === SILENCE) return chord;
  const parts = /^([A-G][#b]?)[^/]*(?:\/([A-G][#b]?))?$/.exec(name);
  const parsed = parts && parse(name);
  if (!parsed) return chord;
  const [, root, bass] = parts;
  const type = getSimpleType(new Set(parsed.intervals), level);
  const shownBass = level === NORMAL ? bass : "";
  return writeChordTiming(joinName({ root, type, bass: shownBass }), eighths, beats, color);
}

function getSimpleType(intervals, level) {
  const isMinor = intervals.has(3) && !intervals.has(4);
  if (level === SIMPLE) return isMinor ? "m" : "";
  const hasFifth = intervals.has(7);
  const hasSeventh = intervals.has(10);
  if (isMinor && intervals.has(6) && !hasFifth) {
    if (intervals.has(9)) return "dim7";
    return hasSeventh ? "m7b5" : "dim";
  }
  if (!isMinor && intervals.has(8) && !hasFifth) return hasSeventh ? "7#5" : "aug";
  if (hasSeventh) return isMinor ? "m7" : "7";
  if (isMinor) return "m";
  return intervals.has(11) ? "maj7" : "";
}

/** Mesure simplifiée ; deux accords devenus identiques se notent « % ». */
export function simplifyBar(bar, level, parse) {
  if (level === FULL) return bar;
  let previous = null;
  return bar.map((chord) => {
    if (chord === SAME_CHORD) return chord;
    const simple = simplifyChord(chord, level, parse);
    const { name, eighths, beats, color } = readChordTiming(simple);
    if (name === previous && !eighths && !beats && !color) return SAME_CHORD;
    previous = name;
    return simple;
  });
}
