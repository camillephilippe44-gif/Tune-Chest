/** Accords proposés pour une tonalité. Calcul pur. */
import { FLAT_NAMES, getNoteNumber, SHARP_NAMES, splitChord } from "./chord-names.js";
import { MODE_SHIFTS, parseKey, toNote } from "./keys.js";

/** Majeures qui s'écrivent avec des bémols : Fa, Sib, Mib, Lab, Réb. */
const FLAT_MAJORS = [5, 10, 3, 8, 1];
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SHIFTS = [MODE_SHIFTS.dor, MODE_SHIFTS.phr, MODE_SHIFTS.min];
/** Accords de la gamme majeure : écart avec la tonique, et type. */
const MAJOR_CHORDS = [
  [0, ""],
  [2, "m"],
  [4, "m"],
  [5, ""],
  [7, ""],
  [9, "m"],
];
const DEFAULT_CHORDS = ["C", "F", "G", "Am"];
/** Type de septième selon la tierce, la quinte et la septième que donne la gamme. */
const SEVENTH_TYPES = { "4,7,11": "maj7", "4,7,10": "7", "3,7,10": "m7", "3,6,10": "m7b5" };

export const isMinorMode = ({ shift }) => MINOR_SHIFTS.includes(shift);
/** Noms des notes, en bémols ou en dièses selon l'armure. */
export const getKeyNoteNames = ({ note, shift }) =>
  FLAT_MAJORS.includes(toNote(note - shift)) ? FLAT_NAMES : SHARP_NAMES;

/** Accords les plus courants d'une tonalité, comme « E dor », en montant depuis la tonique. */
export function listKeyChords(keyName) {
  const key = parseKey(keyName);
  if (!key) return DEFAULT_CHORDS;
  const names = getKeyNoteNames(key);
  const major = toNote(key.note - key.shift);
  const name = (from, interval) => names[toNote(from + interval)];
  const chords = [
    names[key.note] + (isMinorMode(key) ? "m" : ""),
    ...MAJOR_CHORDS.map(([interval, type]) => name(major, interval) + type),
    name(key.note, 10),
    `${name(major, 7)}/${name(major, 11)}`,
  ];
  if (!isMinorMode(key)) chords.push(`${names[key.note]}/${name(key.note, 4)}`);
  return sortByBass([...new Set(chords)], key.note);
}

/** Un accord renversé se place à sa basse : D/F# après F#m. */
function sortByBass(chords, tonic) {
  const rank = (chord) => {
    const { root, bass } = splitChord(chord);
    return 2 * toNote(getNoteNumber(bass || root) - tonic) + (bass ? 1 : 0);
  };
  return chords.sort((a, b) => rank(a) - rank(b));
}

/** Un accord par demi-ton depuis la tonique : ceux de la gamme, et des accords de passage. */
export function listColorChords(keyName) {
  const key = parseKey(keyName);
  if (!key) return [];
  const names = getKeyNoteNames(key);
  const scale = listScale(key);
  const getSeventh = (degree) => getSeventhType(scale, degree);
  return Array.from({ length: 12 }, (_, interval) => {
    const note = toNote(key.note + interval);
    const degree = scale.indexOf(interval);
    if (degree >= 0) return names[note] + getSeventh(degree);
    if (interval === 10) return names[note];
    if (interval === 6 && scale.includes(5) && scale.includes(7)) return `${names[note]}m7b5`;
    const next = scale.indexOf(toNote(interval + 1));
    const leadsToDiminished = next >= 0 && getSeventh(next) === "m7b5";
    return leadsToDiminished ? `${names[note]}m7b5` : `${SHARP_NAMES[note]}dim`;
  });
}
/** Notes de la gamme, en demi-tons depuis la tonique. */
export const listScale = ({ shift }) =>
  MAJOR_SCALE.map((interval) => toNote(interval - shift)).sort((a, b) => a - b);

/** Septième que la gamme donne à un degré (0 : la tonique). */
export function getSeventhType(scale, degree) {
  const intervals = [2, 4, 6].map((step) => toNote(scale[(degree + step) % 7] - scale[degree]));
  return SEVENTH_TYPES[intervals.join()] || (intervals[0] === 4 ? "maj7" : "m7");
}
