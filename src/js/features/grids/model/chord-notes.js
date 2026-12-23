/** Notes d'un accord, pour l'entendre : une basse, puis l'accord autour du do central. */
import { stripChordTiming } from "../../../shared/chord-timing.js";

const NATURAL_NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAME = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;
const MAJOR = [0, 4, 7];
/** Du plus précis au plus général : le premier qui correspond est le bon. */
const TYPES = [
  [/^(m7b5|ø)/, [0, 3, 6, 10]],
  [/^dim7/, [0, 3, 6, 9]],
  [/^dim/, [0, 3, 6]],
  [/^(aug|\+)/, [0, 4, 8]],
  [/^(maj7|M7|Δ)/, [0, 4, 7, 11]],
  [/^m(in)?(7|9|11)/, [0, 3, 7, 10]],
  [/^m(in)?6/, [0, 3, 7, 9]],
  [/^m(?!aj)/, [0, 3, 7]],
  [/^sus2/, [0, 2, 7]],
  [/^sus/, [0, 5, 7]],
  [/^6/, [0, 4, 7, 9]],
  [/^(7|9|11|13)/, [0, 4, 7, 10]],
  [/^5$/, [0, 7]],
];
const BASS_OCTAVE = 36;
const LOWEST_NOTE = 55;
const HIGHEST_NOTE = 67;
const BASS_VOLUME = 0.07;
const NOTE_VOLUME = 0.045;

const getNote = (letter, accidental) =>
  (NATURAL_NOTES[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0) + 12) % 12;

/** Liste de `[numéro MIDI, volume]`, ou `null` si le nom n'est pas un accord. */
export function listChordNotes(chord) {
  const match = NAME.exec(stripChordTiming(String(chord || "").trim()));
  if (!match) return null;
  const [, letter, accidental, type, bassLetter, bassAccidental] = match;
  const root = getNote(letter, accidental);
  const bass = bassLetter ? getNote(bassLetter, bassAccidental) : root;
  const intervals = TYPES.find(([pattern]) => pattern.test(type))?.[1] || MAJOR;
  const notes = new Set(intervals.map((interval) => fitOctave(root + interval)));
  return [[BASS_OCTAVE + bass, BASS_VOLUME], ...[...notes].map((note) => [note, NOTE_VOLUME])];
}

function fitOctave(note) {
  let fitted = note + 48;
  while (fitted < LOWEST_NOTE) fitted += 12;
  while (fitted >= HIGHEST_NOTE) fitted -= 12;
  return fitted;
}
