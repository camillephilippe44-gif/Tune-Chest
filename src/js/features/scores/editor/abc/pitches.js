/**
 * Hauteurs des notes. Une hauteur est un numéro de degré : 0 = do du milieu (`C`), 7 = do au-dessus
 * (`c`), -1 = si en dessous (`B,`). Les altérations sont à part. Aucun accès à l'écran.
 */
export const LETTERS = "CDEFGAB";
const NAMES = ["do", "ré", "mi", "fa", "sol", "la", "si"];
export const DEGREE_COUNT = 7;
const OCTAVE = 12;
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const MIDDLE_C = 60;
const MIDDLE_OCTAVE = 4;
const ACCIDENTAL_SHIFTS = { "^": 1, _: -1, "=": 0, "^^": 2, __: -2 };
const ACCIDENTAL_SIGNS = { "^": "♯", _: "♭", "=": "♮", "^^": "𝄪", __: "𝄫" };

const getDegree = (pitch) => ((pitch % DEGREE_COUNT) + DEGREE_COUNT) % DEGREE_COUNT;
const getOctave = (pitch) => Math.floor(pitch / DEGREE_COUNT);

/** `c'` → 14. */
export function readPitch(letter, octaveMarks) {
  const degree = LETTERS.indexOf(letter.toUpperCase());
  const isHigh = letter === letter.toLowerCase();
  const ups = octaveMarks.split("'").length - 1;
  const downs = octaveMarks.split(",").length - 1;
  return degree + DEGREE_COUNT * (Number(isHigh) + ups - downs);
}

export function writePitch(pitch) {
  const letter = LETTERS[getDegree(pitch)];
  const octave = getOctave(pitch);
  return octave <= 0 ? letter + ",".repeat(-octave) : letter.toLowerCase() + "'".repeat(octave - 1);
}

export const getAccidentalSign = (accidental) => ACCIDENTAL_SIGNS[accidental] || "";
/** Nom et octave, comme `fa♯4`. */
export const namePitch = (pitch, accidental) =>
  NAMES[getDegree(pitch)] + getAccidentalSign(accidental) + (MIDDLE_OCTAVE + getOctave(pitch));

/** `signature` : altérations à la clé, `{ F: 1, C: 1 }`. */
export function toMidi(pitch, accidental, signature) {
  const degree = getDegree(pitch);
  const shift = ACCIDENTAL_SHIFTS[accidental] ?? signature[LETTERS[degree]] ?? 0;
  return MIDDLE_C + OCTAVE * getOctave(pitch) + SEMITONES[degree] + shift;
}

/** Écriture d'une touche de piano dans la tonalité : `{ accidental, pitch }`. */
export function fromMidi(midi, signature) {
  const semitone = midi % OCTAVE;
  const firstPitch = (Math.floor(midi / OCTAVE) - 1 - MIDDLE_OCTAVE) * DEGREE_COUNT;
  const natural = SEMITONES.indexOf(semitone);
  if (natural >= 0) {
    return { accidental: signature[LETTERS[natural]] ? "=" : "", pitch: firstPitch + natural };
  }
  const below = SEMITONES.indexOf(semitone - 1);
  const above = SEMITONES.indexOf(semitone + 1);
  if (signature[LETTERS[below]] === 1) return { accidental: "", pitch: firstPitch + below };
  if (signature[LETTERS[above]] === -1) return { accidental: "", pitch: firstPitch + above };
  return { accidental: "^", pitch: firstPitch + below };
}

/** Même note, à l'octave la plus proche d'une autre. */
export const findNearest = (degree, reference) =>
  degree + DEGREE_COUNT * Math.round((reference - degree) / DEGREE_COUNT);
