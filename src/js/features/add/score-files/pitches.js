/** Notes, tonalités et durées, de MusicXML à ABC (aucun accès au document). */

/** Tonalités majeures, de sept bémols à sept dièses. */
const MAJOR_KEYS = "Cb Gb Db Ab Eb Bb F C G D A E B F# C#".split(" ");
const NO_SIGN = 7;
/** Nom du mode → décalage dans la liste des tonalités, et nom en ABC. */
const MODES = {
  major: [0, "maj"],
  ionian: [0, "maj"],
  minor: [3, "min"],
  aeolian: [3, "min"],
  dorian: [2, "dor"],
  phrygian: [4, "phr"],
  lydian: [-1, "lyd"],
  mixolydian: [1, "mix"],
  locrian: [5, "loc"],
};
const SHARPS_ORDER = "FCGDAEB";
const FLATS_ORDER = "BEADGCF";
const ACCIDENTALS = { 2: "^^", 1: "^", 0: "=", "-1": "_", "-2": "__" };
/** Octave des minuscules en ABC : `c` est le do 5. */
const LOWERCASE_OCTAVE = 5;

/** `fifths` : nombre de dièses à la clé, négatif pour des bémols. */
export function getKeyName(fifths, mode) {
  const [shift, suffix] = MODES[mode] || MODES.major;
  const index = Math.max(0, Math.min(MAJOR_KEYS.length - 1, fifths + NO_SIGN + shift));
  return MAJOR_KEYS[index] + suffix;
}

/** Altérations à la clé : `{ F: 1, C: 1 }` pour ré majeur. */
export function getKeyAlterations(fifths) {
  const letters = fifths > 0 ? SHARPS_ORDER : FLATS_ORDER;
  const altered = letters.slice(0, Math.abs(fifths));
  return Object.fromEntries([...altered].map((letter) => [letter, Math.sign(fifths)]));
}

export const getAccidental = (alteration) => ACCIDENTALS[alteration] || "=";

/** Do 4 → `C`, do 5 → `c`, do 6 → `c'`, do 3 → `C,`. */
export function getNoteName(step, octave) {
  if (octave >= LOWERCASE_OCTAVE) {
    return step.toLowerCase() + "'".repeat(octave - LOWERCASE_OCTAVE);
  }
  return step + ",".repeat(Math.max(0, LOWERCASE_OCTAVE - 1 - octave));
}

/** Durée en croches, en fraction : 1 → rien, 2 → `2`, 1/2 → `/`, 3/2 → `3/2`. */
export function writeLength(numerator, denominator) {
  if (numerator <= 0) return "";
  const divisor = getDivisor(numerator, denominator);
  const top = numerator / divisor;
  const bottom = denominator / divisor;
  if (bottom === 1) return top === 1 ? "" : String(top);
  if (top === 1) return bottom === 2 ? "/" : `/${bottom}`;
  return `${top}/${bottom}`;
}

const getDivisor = (a, b) => (b ? getDivisor(b, a % b) : a);
