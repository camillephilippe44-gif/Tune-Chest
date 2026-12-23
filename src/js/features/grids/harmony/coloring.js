/** Outils pour colorer une grille : quel accord va avec quelles notes. Calcul pur. */
import { readChordTiming, SAME_CHORD } from "../../../shared/chord-timing.js";
import { getNoteNumber } from "../../../shared/music/chord-names.js";
import { toNote } from "../../../shared/music/keys.js";
import { splitName } from "../model/chord-name.js";
import { isOnBeat } from "./melody.js";

const TOLERANCE = 1e-6;
const INTERVALS = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  5: [0, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6, 9],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  6: [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  9: [0, 4, 7, 10, 2],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  aug: [0, 4, 8],
};

/** `{ note, root, type, bass, eighths, beats }`, ou `null`. */
export function readChord(chord) {
  const { name, eighths, beats } = readChordTiming(chord);
  const parts = splitName(name);
  const note = parts && getNoteNumber(parts.root);
  return parts && note !== undefined ? { ...parts, note, eighths, beats } : null;
}
/** Notes d'un accord ; `null` si son type n'est pas connu. */
export const listChordNotes = (note, type) =>
  INTERVALS[type] ? INTERVALS[type].map((interval) => toNote(note + interval)) : null;

/** Notes de la mélodie entendues entre deux moments d'une mesure. */
export const listNotesBetween = (melody, bar, start, end) =>
  (melody.bars[bar] || []).filter(
    ({ time, length }) => time < end - TOLERANCE && time + length > start + TOLERANCE,
  );
/** Notes de la mélodie entendues pendant le `index`-ième accord d'une mesure. */
export function listNotesUnder(melody, bars, bar, index) {
  const length = melody.barLength / bars[bar].length;
  return listNotesBetween(melody, bar, index * length, (index + 1) * length);
}

/**
 * Vrai si l'accord va avec ces notes : au moins `minimum` (de 0 à 1) en font partie, et aucune note
 * importante ne frotte. `onlyLong` : seules les notes d'au moins un temps comptent comme importantes.
 */
export function fitsMelody(chordNotes, notes, { minimum, beat, onlyLong = false }) {
  if (!chordNotes) return false;
  const isImportant = ({ time, length }) =>
    length >= beat - TOLERANCE || (!onlyLong && isOnBeat(time, beat));
  const isRubbing = ({ note }) => [1, 11].some((gap) => chordNotes.includes(toNote(note + gap)));
  let total = 0;
  let inChord = 0;
  for (const heard of notes) {
    total += heard.weight;
    if (chordNotes.includes(heard.note)) inChord += heard.weight;
    else if (isImportant(heard) && isRubbing(heard)) return false;
  }
  return !total || inChord / total >= minimum;
}

/** Accord entendu à la fin de cette mesure, ou `null`. */
export function findLastChord(bars, bar) {
  for (let index = bar; index >= 0; index--) {
    const chords = bars[index].filter((chord) => chord !== SAME_CHORD);
    if (chords.length) return chords[chords.length - 1];
  }
  return null;
}
