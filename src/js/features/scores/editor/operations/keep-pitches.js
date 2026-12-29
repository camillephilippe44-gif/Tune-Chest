/**
 * Une altération vaut jusqu'à la fin de la mesure. Après une note jouée ou un chiffre tapé, chaque
 * note doit garder la hauteur prévue : une altération est écrite devant celles qui changeraient.
 */
import { readPitch, toMidi } from "../../../../shared/abc/pitches.js";
import { isPlainNote, writeNote } from "../abc/notes.js";
import { applyEdits, getSelectedIndex, readNoteAt } from "../abc/score.js";

const ACCIDENTALS = ["=", "^", "_"];

/** À appeler avant le changement ; rend l'opération à enchaîner après. `midi` : la note écrite. */
export function keepPitches(score, midi, { isReplacing }) {
  const expected = score.notes.map(({ pitches }) => pitches);
  const index = getSelectedIndex(score);
  const place = index < 0 ? expected.length : index + Number(!isReplacing);
  expected.splice(place, Number(isReplacing), [midi]);
  return restorePitches(expected);
}

/** Opération à enchaîner ; `expected` : hauteurs (MIDI) de chaque note, ou `null` pour l'ignorer. */
export const restorePitches = (expected) => (changed) => correctFirst(changed, expected);

/** Corrige la première note fausse, puis recommence : elle peut en changer d'autres après elle. */
function correctFirst(score, expected) {
  const { abc, notes, selection } = score;
  if (notes.length !== expected.length) return null;
  for (const [index, note] of notes.entries()) {
    if (!isWrong(note.pitches, expected[index])) continue;
    const written = readNoteAt(abc, note);
    const accidental = isPlainNote(written) && findAccidental(written, expected[index][0]);
    if (!accidental || accidental === written.accidental) continue;
    const text = writeNote({ ...written, accidental });
    const edit = { start: note.textStart, end: note.end, text };
    return {
      abc: applyEdits(abc, [edit]),
      selection: shift(selection, edit),
      followUps: [(next) => correctFirst(next, expected)],
    };
  }
  return null;
}

const isWrong = (heard, expected) =>
  heard?.length === 1 && expected?.length === 1 && heard[0] !== expected[0];
const findAccidental = ({ letter, octave }, midi) =>
  ACCIDENTALS.find((sign) => toMidi(readPitch(letter, octave), sign, {}) === midi);

function shift(selection, { start, end, text }) {
  if (!selection) return selection;
  const change = text.length - (end - start);
  const move = (position) => (position > start ? position + change : position);
  return { ...selection, start: move(selection.start), end: move(selection.end) };
}
