/**
 * Une altération vaut jusqu'à la fin de la mesure. Après une note jouée, un chiffre tapé ou une
 * altération mise à la main, chaque note doit garder la hauteur prévue : une altération est écrite
 * devant celles qui changeraient.
 */
import { readPitch, toMidi } from "../../../../shared/abc/pitches.js";
import { isPlainNote, writeNote } from "../abc/notes.js";
import { applyEdits, areInSameBar, getSelectedIndex, readNoteAt } from "../abc/score.js";

const ACCIDENTALS = ["=", "^", "_"];

/** À appeler avant le changement ; rend l'opération à enchaîner après. `midi` : la note écrite. */
export function keepPitches(score, midi, { isReplacing }) {
  const expected = score.notes.map(({ pitches }) => pitches);
  const index = getSelectedIndex(score);
  const place = index < 0 ? expected.length : index + Number(!isReplacing);
  expected.splice(place, Number(isReplacing), [midi]);
  return (changed) => correctFirst(changed, expected);
}

/**
 * De même quand la note choisie change d'altération ou de hauteur : les autres ne bougent pas, et elle
 * sonne comme elle est écrite, même après une altération. `note` : la note écrite, simple ou double.
 */
export function keepOtherPitches(score, note) {
  const expected = score.notes.map(({ pitches }) => pitches);
  const index = getSelectedIndex(score);
  const written = isPlainNote(note) && readPitch(note.letter, note.octave);
  const midi = written === false ? null : toMidi(written, note.accidental, score.signature);
  expected[index] = midi === null ? undefined : [midi];
  // Une note liée est la même note tenue : elle suit.
  let last = note;
  for (let next = index + 1; midi !== null && last?.suffix?.includes("-"); next++) {
    if (!expected[next]) break;
    expected[next] = [midi];
    last = readNoteAt(score.abc, score.notes[next]);
  }
  return (changed) => dropNeedlessSign(changed, note, expected) || correctFirst(changed, expected);
}

/** Altération retirée : le ♮ écrit sur la même note, plus loin dans la mesure, ne sert plus. */
function dropNeedlessSign(score, { accidental, letter, octave }, expected) {
  if (accidental || !letter) return null;
  const { abc, notes, signature } = score;
  const natural = toMidi(readPitch(letter, octave), "", signature);
  for (let index = getSelectedIndex(score) + 1; index < notes.length; index++) {
    if (!areInSameBar(abc, notes[index - 1], notes[index])) return null;
    const next = readNoteAt(abc, notes[index]);
    if (!isPlainNote(next) || next.letter !== letter || next.octave !== octave) continue;
    if (!next.accidental || expected[index]?.[0] !== natural) return null;
    const text = writeNote({ ...next, accidental: "" });
    const edit = { start: notes[index].textStart, end: notes[index].end, text };
    return {
      abc: applyEdits(abc, [edit]),
      followUps: [(changed) => correctFirst(changed, expected)],
    };
  }
  return null;
}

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
