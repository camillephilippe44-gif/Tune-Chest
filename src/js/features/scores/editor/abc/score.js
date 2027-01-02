/**
 * Partition en cours d'écriture, comme les opérations la reçoivent :
 *
 * - `abc` : le texte ;
 * - `notes` : `[{ start, end, textStart, textEnd, length, isRest, midi }]`, dans l'ordre. `start` et
 *   `end` sont les positions dans le texte, espaces compris ; `textStart` et `textEnd` sans espaces ;
 *   `length` en rondes, triolets compris ;
 * - `selection` : `null`, ou `{ start, end, isRange, isBar }` ;
 * - `meter` : `{ num, den }` ou `null` ; `signature` : altérations à la clé, `{ F: 1 }`.
 *
 * Une opération rend ce qui change : voir `editor.js`. Aucun accès à l'écran.
 */
import { getUnit, toWholeNotes } from "../../../../shared/abc/lengths.js";
import { numberBars, SECTION_BAR } from "../../../../shared/music/bar-numbers.js";
import { hasBarLine, readNote } from "./notes.js";

export function findNoteIndex(notes, position) {
  const exact = notes.findIndex(({ start }) => start === position);
  if (exact >= 0) return exact;
  return notes.findIndex(({ start, end }) => start <= position && end > position);
}
export const getSelectedIndex = ({ notes, selection }) =>
  selection ? findNoteIndex(notes, selection.start) : -1;
export const listSelectedNotes = ({ notes, selection }) =>
  notes.filter(({ start, end }) => end > selection.start && start < selection.end);

export const getNoteText = (abc, { start, end }) => abc.slice(start, end);
export const readNoteAt = (abc, { textStart, end }) => readNote(abc.slice(textStart, end));
/** Note choisie, ou `null` si plusieurs le sont. */
export const readSelectedNote = ({ abc, selection }) =>
  selection && !selection.isRange ? readNote(abc.slice(selection.start, selection.end)) : null;

export const selectNote = ({ textStart, end }) => ({ start: textStart, end });
export function selectRange(notes, first, last) {
  if (first === last) return selectNote(notes[first]);
  return { start: notes[first].textStart, end: notes[last].end, isRange: true };
}

// Mesures
export const areInSameBar = (abc, note, next) => !hasBarLine(abc.slice(note.end, next.start));

/** Première et dernière notes de la mesure qui contient la note `index`. */
export function findBar({ abc, notes }, index) {
  let first = index;
  let last = index;
  while (first > 0 && areInSameBar(abc, notes[first - 1], notes[first])) first--;
  while (last < notes.length - 1 && areInSameBar(abc, notes[last], notes[last + 1])) last++;
  return { first, last };
}

/** Numéro de la mesure de la note `index`, comme sous la portée ; 0 pour la levée. */
export function getBarNumber({ abc, notes, meter }, index) {
  const bars = [];
  let bar = 0;
  notes.forEach((note, position) => {
    const gap = position ? abc.slice(notes[position - 1].end, note.start) : "|";
    if (hasBarLine(gap)) bars.push({ length: 0, isAfterEdge: SECTION_BAR.test(gap) });
    bars[bars.length - 1].length += note.length;
    if (position === index) bar = bars.length - 1;
  });
  const lengths = bars.map(({ length }) => length);
  return numberBars(lengths, getBarLength(meter), (place) => bars[place].isAfterEdge)[bar];
}

export const getBarLength = (meter) => (meter ? meter.num / meter.den : 0);
/** Mesure ternaire : 6/8, 9/8, 12/8. */
export const isCompound = (meter) => meter?.den === 8 && meter.num % 3 === 0 && meter.num >= 6;

/** Durée d'une note comme elle est écrite, en rondes, sans compter les triolets. */
export const getWrittenLength = (abc, { length }) => toWholeNotes(length, getUnit(abc));

// Résultats d'une opération
export const warn = (message) => ({ message, isWarning: true });
export const replaceText = (text, start, end, replacement) =>
  text.slice(0, start) + replacement + text.slice(end);
/** Applique des changements `{ start, end, text }` qui ne se chevauchent pas. */
export const applyEdits = (abc, edits) =>
  [...edits]
    .sort((a, b) => b.start - a.start || b.end - a.end)
    .reduce((text, edit) => replaceText(text, edit.start, edit.end, edit.text), abc);
/** Remplace la note choisie ; `selectedLength` : longueur du texte choisi ensuite. */
export function replaceSelection({ abc, selection }, text, selectedLength = text.length) {
  const { start, end } = selection;
  return {
    abc: replaceText(abc, start, end, text),
    selection: { start, end: start + selectedLength },
  };
}
