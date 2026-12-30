/**
 * Partition libre : les mesures sont déjà là, avec un silence dans chacune. Une note jouée prend la
 * place du silence, au lieu de pousser la suite.
 */
import { isRest } from "../abc/notes.js";
import { fromFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { getSelectedIndex, readNoteAt, replaceText, selectNote } from "../abc/score.js";
import { regroup } from "./grouping.js";
import { pasteOver } from "./paste-over.js";

/** `written` : `{ text, length }`, en rondes. `null` s'il n'y a pas de silence à cet endroit. */
export function fillRest(score, { text, length, name }) {
  const rest = findRest(score);
  if (!rest) return null;
  const { abc, selection } = pasteOver(
    { ...score, selection: selectNote(rest) },
    { notes: [{ text, space: "", length }], s: text },
  );
  return {
    abc,
    selection: selectNoteRange(selection),
    followUps: [selectLastWritten(selection), splitNextRest, regroup],
    message: `Note ajoutée : ${name}.`,
  };
}
const selectNoteRange = ({ start, end }) => ({ start, end });

/** Le silence choisi, celui qui suit la note choisie, sinon le premier de la partition. */
function findRest(score) {
  const { abc, notes, selection } = score;
  const isFree = (note) => Boolean(note) && isRest(readNoteAt(abc, note));
  if (!selection) return notes.find(isFree) || null;
  const index = getSelectedIndex(score);
  return [notes[index], notes[index + 1]].find(isFree) || null;
}

/** Une note qui passe la barre est coupée en deux, liées : on continue après la seconde. */
const selectLastWritten =
  ({ start, end }) =>
  ({ abc, notes }) => {
    const written = notes.filter((note) => note.textStart >= start && note.textStart < end);
    return written.length ? { abc, selection: selectNote(written[written.length - 1]) } : null;
  };

/** Durées d'un silence simple, en seizièmes de ronde, de la plus courte à la plus longue. */
const REST_LENGTHS = [1, 2, 4, 8];
const SIXTEENTHS = 16;

/** Ce qui reste du silence s'écrit avec des silences simples : « z5 » devient « z z4 ». */
function splitNextRest(score) {
  const { abc, notes, selection } = score;
  const rest = notes[getSelectedIndex(score) + 1];
  if (!rest || !isRest(readNoteAt(abc, rest))) return null;
  const count = Math.round(rest.length * SIXTEENTHS);
  const parts = REST_LENGTHS.filter((length) => count & length);
  const isExact = Math.abs(rest.length * SIXTEENTHS - count) < 0.01 && count < SIXTEENTHS;
  if (!isExact || parts.length < 2) return null;
  const unit = getUnit(abc);
  const text = parts.map((length) => `z${fromFraction([length, SIXTEENTHS], unit)}`).join(" ");
  return { abc: replaceText(abc, rest.textStart, rest.textEnd, text), selection };
}
