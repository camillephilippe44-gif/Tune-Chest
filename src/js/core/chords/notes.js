/** Noms des notes. Une note est un nombre de 0 (Do) à 11 (Si). */
const USUAL_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const NATURAL_NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Ramène un nombre de demi-tons entre 0 et 11. */
export const wrapNote = (semitones) => ((semitones % 12) + 12) % 12;

/** `accidental` : `#`, `b`, ou rien pour l'orthographe courante (Eb, F#…). */
export function nameNote(note, accidental) {
  const names = { "#": SHARP_NAMES, b: FLAT_NAMES }[accidental] || USUAL_NAMES;
  return names[wrapNote(note)];
}

export function readNote(letter, accidental) {
  if (/[#♯]/.test(accidental)) return wrapNote(NATURAL_NOTES[letter] + 1);
  if (/[b♭]/.test(accidental)) return wrapNote(NATURAL_NOTES[letter] - 1);
  return NATURAL_NOTES[letter];
}
