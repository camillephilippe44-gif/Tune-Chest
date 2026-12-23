/** Tonalités et notes, sans écran. Une note est un nombre de demi-tons au-dessus de do, de 0 à 11. */

export const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const LETTER_NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Demi-tons entre la tonique d'un mode et celle du ton majeur qui a les mêmes notes. */
export const MODE_SHIFTS = {
  maj: 0,
  major: 0,
  ion: 0,
  dor: 2,
  dorian: 2,
  phr: 4,
  lyd: 5,
  mix: 7,
  mixolydian: 7,
  min: 9,
  minor: 9,
  m: 9,
  aeo: 9,
  loc: 11,
};
const KEY =
  /^\s*([A-G])([#b]?)\s*(major|maj|ion|dorian|dor|phr|lyd|mixolydian|mix|minor|min|m|aeo|loc)?/i;

/** Dièses (positifs) ou bémols (négatifs) à la clé, pour chaque tonique majeure. */
const MAJOR_FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
const SHARP_ORDER = "FCGDAEB";
const FLAT_ORDER = "BEADGCF";

export const toNote = (number) => ((number % 12) + 12) % 12;

/** « Edor » → `{ note: 4, shift: 2 }` ; `null` si la tonalité est inconnue. */
export function parseKey(key) {
  const match = KEY.exec(String(key || ""));
  if (!match) return null;
  const [, letter, accidental, mode = "maj"] = match;
  const alteration = { "#": 1, b: -1 }[accidental] || 0;
  return {
    note: toNote(LETTER_NOTES[letter.toUpperCase()] + alteration),
    shift: MODE_SHIFTS[mode.toLowerCase()],
  };
}

export const countFifths = ({ note, shift }) => MAJOR_FIFTHS[toNote(note - shift)];

/** Armure : `{ F: 1, C: 1 }` pour deux dièses. */
export function getSignature(fifths) {
  const letters = fifths > 0 ? SHARP_ORDER.slice(0, fifths) : FLAT_ORDER.slice(0, -fifths);
  const alteration = Math.sign(fifths);
  return Object.fromEntries(fifths ? [...letters].map((letter) => [letter, alteration]) : []);
}
/** Lettre de chaque note de la gamme : `{ 6: "F" }` si le fa est dièse. */
export function spellScale(fifths) {
  const signature = getSignature(fifths);
  const spelling = {};
  for (const [letter, note] of Object.entries(LETTER_NOTES)) {
    spelling[toNote(note + (signature[letter] || 0))] = letter;
  }
  return spelling;
}
/** Notes altérées à la clé d'une tonalité : `{ F: 1 }` pour « Gmaj ». */
export const readSignature = (key) =>
  getSignature(countFifths(parseKey(key) || { note: 0, shift: 0 }));
