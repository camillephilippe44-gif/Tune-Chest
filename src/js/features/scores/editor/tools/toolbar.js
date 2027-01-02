/** Boutons de l'éditeur : lesquels sont actifs, et ce qu'ils montrent. */
import { getUnit, simplify, toFraction } from "../../../../shared/abc/lengths.js";
import { listNotesToShift } from "../operations/shift.js";
import { describeUnrolling } from "../operations/unroll-repeats.js";
import { isSounding } from "../abc/notes.js";
import {
  getBarNumber,
  getNoteText,
  getSelectedIndex,
  listSelectedNotes,
  readSelectedNote,
} from "../abc/score.js";
import { isOptional } from "../../../../shared/abc/optional-notes.js";
import { showBeams } from "./beams.js";
import { showDoubleNote } from "./double-note.js";
import { describeSelectedNote } from "./selected-note.js";

/** Conditions des boutons marqués `data-need`. */
const NEEDS = {
  /** Une ou plusieurs notes choisies. */
  selection: (note, selection) => Boolean(selection),
  /** Une seule : note, silence ou accord. */
  element: (note) => Boolean(note),
  /** Une seule note, ou double note ; pas un silence. */
  note: (note) => isSounding(note),
};

/** `settings` : `{ length, isLooping, copied }`. */
export function refreshToolbar(session, refs, settings) {
  const { score, history } = session;
  const note = readSelectedNote(score);
  for (const button of refs.editor.querySelectorAll("[data-need]")) {
    button.disabled = !NEEDS[button.dataset.need](note, score.selection);
  }
  refs.selectedNote.replaceChildren(...describeSelectedNote(score));
  showDoubleNote(refs, note, score.head);
  showOptional(score, refs);
  refs.undo.disabled = !history.canUndo;
  refs.redo.disabled = !history.canRedo;
  refs.extend.classList.toggle("p", session.isExtending);
  refs.brace.classList.toggle("p", session.isChoosingBars);
  refs.loop.classList.toggle("on", settings.isLooping);
  refs.copied.classList.toggle("has-notes", Boolean(session.copiedRange));
  refs.copied.textContent = settings.copied
    ? `Copié : ${settings.copied.n} note(s)`
    : "Rien de copié pour l’instant.";
  const index = getSelectedIndex(score);
  const barNumber = index < 0 ? 0 : getBarNumber(score, index);
  refs.playStart.textContent = barNumber ? `▶ part de la mesure ${barNumber}` : "▶ part du début";
  refs.view.title = session.isLine
    ? "Afficher la page entière"
    : "Afficher sur une seule ligne qui défile";
  refs.editor.classList.toggle("is-line", session.isLine);
  showShiftTarget(score, refs);
  showBeams(score, refs);
  refs.unrollTarget.textContent = describeUnrolling(score);
  showLength(score, refs, note, settings.length);
  showField(refs.key, score.abc);
  showField(refs.meter, score.abc);
}

/** Ce que les boutons ▲ ▼ vont déplacer. */
function showShiftTarget(score, { shiftTarget }) {
  const count = listNotesToShift(score).length;
  if (!score.selection) shiftTarget.textContent = "Toute la partition (aucune note choisie)";
  else if (count === 1) shiftTarget.textContent = "La note choisie seulement";
  else shiftTarget.textContent = `${count} notes choisies seulement`;
}

/** Bouton « Parenthèses », dans deux panneaux : allumé si toutes les notes choisies en ont. */
function showOptional(score, { editor }) {
  const notes = score.selection ? listSelectedNotes(score) : [];
  const isOn = notes.length > 0 && notes.every((one) => isOptional(getNoteText(score.abc, one)));
  for (const button of editor.querySelectorAll('[data-action="toggleOptional"]')) {
    button.classList.toggle("on", isOn);
  }
}

/** Durée de la note choisie, sans son point ; sinon, celle des prochaines notes. */
function showLength({ abc }, refs, note, currentLength) {
  let [numerator, denominator] = note ? toFraction(note.length, getUnit(abc)) : currentLength;
  if (note && numerator % 3 === 0) numerator = (numerator / 3) * 2;
  const shown = simplify([numerator, denominator]).join("/");
  for (const button of refs.editor.querySelectorAll('[data-action="setLength"]')) {
    button.classList.toggle("on", button.dataset.value === shown);
  }
}

/** Tonalité ou chiffrage écrit dans la partition ; il est ajouté à la liste s'il n'y est pas. */
function showField(select, abc) {
  const value = new RegExp(`^${select.dataset.field}:\\s*([^\\s%]+)`, "m").exec(abc)?.[1];
  if (!value) return;
  if (![...select.options].some((option) => option.value === value)) select.add(new Option(value));
  select.value = value;
}
