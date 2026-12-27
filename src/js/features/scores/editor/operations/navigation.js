/** Choisir une autre note, une mesure ou plusieurs notes. Ces fonctions ne changent pas le texte. */
import {
  findBar,
  findNoteIndex,
  getSelectedIndex,
  listSelectedNotes,
  selectNote,
  selectRange,
} from "../abc/score.js";

const clamp = (index, { length }) => Math.max(0, Math.min(length - 1, index));

export function selectAt({ notes }, index) {
  if (!notes.length) return null;
  return { selection: selectNote(notes[clamp(index, notes)]), isHeard: true };
}

/** `direction` : 1 vers la fin, -1 vers le début. */
export function selectNextNote(score, direction) {
  const { notes, selection } = score;
  if (!selection) return selectAt(score, direction > 0 ? 0 : notes.length - 1);
  if (!selection.isRange) return selectAt(score, getSelectedIndex(score) + direction);
  const { first, last } = getRange(score);
  return selectAt(score, direction > 0 ? last : first);
}

/** Vers le début : d'abord au début de la mesure, puis à la mesure d'avant. */
export function selectNextBar(score, direction) {
  const { notes } = score;
  if (!notes.length) return null;
  const index = getSelectedIndex(score);
  if (index < 0) return selectAt(score, direction > 0 ? 0 : findBar(score, notes.length - 1).first);
  const { first, last } = findBar(score, index);
  if (direction > 0) return selectAt(score, last < notes.length - 1 ? last + 1 : first);
  if (index > first || first === 0) return selectAt(score, first);
  return selectAt(score, findBar(score, first - 1).first);
}

export function getRange(score) {
  const selected = listSelectedNotes(score);
  const first = findNoteIndex(score.notes, selected[0].start);
  return { first, last: first + selected.length - 1 };
}

/** Choisit de la note `anchor` (fixe) à la note `cursor`. */
export function selectBetween({ notes }, anchor, cursor) {
  const [first, last] = [Math.min(anchor, cursor), Math.max(anchor, cursor)];
  if (first === last) return { selection: selectNote(notes[first]), isHeard: true };
  return {
    selection: { ...selectRange(notes, first, last), anchor, cursor },
    message: `${last - first + 1} notes sélectionnées`,
  };
}
export function getAnchor(score) {
  const { selection } = score;
  if (!selection.isRange) return getSelectedIndex(score);
  return selection.anchor ?? getRange(score).first;
}

export function extendSelection(score, direction) {
  const { notes, selection } = score;
  if (!notes.length) return null;
  if (!selection) return selectNextNote(score, direction);
  const anchor = getAnchor(score);
  const cursor = selection.isRange ? (selection.cursor ?? getRange(score).last) : anchor;
  return selectBetween(score, anchor, clamp(cursor + direction, notes));
}

/** Étend la sélection jusqu'à une note touchée, d'un côté ou de l'autre. */
export function extendTo(score, index) {
  const { first, last } = getRange(score);
  const { selection } = selectBetween(score, Math.min(first, index), Math.max(last, index));
  return { selection, message: "" };
}

export function selectBar(score) {
  const index = getSelectedIndex(score);
  if (index < 0) return null;
  const { first, last } = findBar(score, index);
  const { start } = selectNote(score.notes[first]);
  return {
    selection: { start, end: score.notes[last].end, isRange: true, isBar: true },
    message: "Mesure sélectionnée : ⌫ pour la supprimer.",
  };
}

export function selectAll({ notes }, message) {
  if (!notes.length) return null;
  const { start } = selectNote(notes[0]);
  return { selection: { start, end: notes[notes.length - 1].end, isRange: true }, message };
}
