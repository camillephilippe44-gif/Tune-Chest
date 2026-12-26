/** Durée de la note choisie, silences, et passage d'une note longue à 2 ou 3 croches. */
import {
  fromFraction,
  getUnit,
  isSameLength,
  readLength,
  scaleLength,
} from "../../../../shared/abc/lengths.js";
import { addOptional, isOptional } from "../../../../shared/abc/optional-notes.js";
import { hasBarLine, isChord, isPlainNote, isRest, removeRoll, writeHead } from "../abc/notes.js";
import {
  getSelectedIndex,
  getWrittenLength,
  isCompound,
  readNoteAt,
  readSelectedNote,
  warn,
} from "../abc/score.js";
import { removeRollSigns } from "./marks.js";
import { editNote } from "./pitch.js";

const QUARTER = 1 / 4;
const DOTTED_QUARTER = 3 / 8;
const EIGHTH = 1 / 8;

/** `fraction` : durée en fraction de ronde, `[1, 8]` pour une croche. */
export const setLength = (score, fraction) =>
  editNote(score, (note) => ({ ...note, length: fromFraction(fraction, getUnit(score.abc)) }));

export const toggleDot = (score) =>
  editNote(score, (note) => {
    const isDotted = readLength(note.length)[0] % 3 === 0;
    const length = isDotted ? scaleLength(note.length, 2, 3) : scaleLength(note.length, 3, 2);
    return { ...note, length };
  });

export const toggleRest = (score) =>
  editNote(score, (note) => {
    const { prefix, length, suffix } = note;
    if (isChord(note)) return { prefix: "", ...createHead("z"), length, suffix };
    return { prefix, ...createHead(isRest(note) ? "c" : "z"), length, suffix };
  });
const createHead = (letter) => ({ accidental: "", letter, octave: "" });

/** Noire ⇄ 2 croches (`count` = 2), noire pointée ⇄ 3 croches (`count` = 3). */
export function toggleSplit(score, count) {
  if (!score.selection) return null;
  const note = readSelectedNote(score);
  if (!isPlainNote(note)) return warn("Touche une note.");
  const length = getWrittenLength(score.abc, note);
  if (isSameLength(length, count === 3 ? DOTTED_QUARTER : QUARTER)) {
    return split(score, note, count);
  }
  if (isSameLength(length, EIGHTH)) return merge(score, note, count);
  return warn(
    count === 3
      ? "Touche une noire pointée (ou la 1re de 3 croches)."
      : "Touche une noire (ou la 1re de 2 croches).",
  );
}

function split(score, note, count) {
  const { abc, selection, meter } = score;
  const isTernary = isCompound(meter);
  const isJoined = count === 3 ? !isTernary : isTernary || isBeforeShortNote(score);
  const length = scaleLength(note.length, 1, count);
  const first = removeRollSigns(removeRoll(note.prefix)) + writeHead(note) + length;
  const mark = isOptional(note.prefix) ? addOptional("") : "";
  const others = (mark + note.letter + note.octave + length).repeat(count - 1);
  const rest = abc.slice(selection.end);
  return {
    abc:
      abc.slice(0, selection.start) + first + others + (isJoined ? rest : ` ${rest.trimStart()}`),
    selection: { start: selection.start, end: selection.start + first.length },
    message: describeSplit(count, isJoined, isTernary),
  };
}

function describeSplit(count, isJoined, isTernary) {
  const change = count === 3 ? "Noire pointée → 3 croches" : "Noire → 2 croches";
  if (!isJoined) return `${change} liées entre elles.`;
  if (count === 2 && !isTernary) return `${change} liées aux croches suivantes (groupe de 4).`;
  return `${change} liées à la croche suivante.`;
}

function isBeforeShortNote(score) {
  const { abc, notes, selection } = score;
  const next = notes[getSelectedIndex(score) + 1];
  if (!next || hasBarLine(abc.slice(selection.end, next.start))) return false;
  const note = readNoteAt(abc, next);
  if (!note || isChord(note) || /\(\d/.test(note.prefix)) return false;
  const length = getWrittenLength(abc, note);
  return length < QUARTER && !isSameLength(length, QUARTER);
}

function merge(score, note, count) {
  const { abc, notes, selection } = score;
  const index = getSelectedIndex(score);
  const others = notes.slice(index + 1, index + count);
  if (others.length < count - 1) return warn("Il manque des croches après celle-ci.");
  const last = others[others.length - 1];
  const areSimilar = others.every((other) => {
    const read = readNoteAt(abc, other);
    return isPlainNote(read) && read.length === note.length;
  });
  if (!areSimilar || hasBarLine(abc.slice(selection.start, last.start))) {
    return warn(
      `Pour regrouper, touche la 1re de ${count} croches qui se suivent dans la même mesure.`,
    );
  }
  const text = note.prefix + writeHead(note) + scaleLength(note.length, count, 1);
  return {
    abc: `${abc.slice(0, selection.start)}${text} ${abc.slice(last.end).trimStart()}`,
    selection: { start: selection.start, end: selection.start + text.length },
    message: `${count} croches → ${count === 3 ? "noire pointée" : "noire"}.`,
  };
}
