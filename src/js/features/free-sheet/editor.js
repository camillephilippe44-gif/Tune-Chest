/**
 * Feuille en cours d'écriture : ce qui est choisi, l'historique, et l'enregistrement.
 *
 * `state.selection` : `null`, un élément `{ elementId, row, diagramId }`, ou une mesure
 * `{ elementId, barIndex, part }`. `state.span` : plusieurs mesures choisies (bar-span.js).
 * `state.lastPart` : place du dernier accord écrit dans la mesure.
 */
import { saveData } from "../../bridges/common.js";
import { getCapoShift, isKnownKey } from "../../bridges/sheet.js";
import { transposeChord } from "../../shared/music/chord-names.js";
import { getBeatIndex, isPlayedChord } from "../../shared/music/bar-places.js";
import { listBars, removeEmptyBlocks } from "./elements.js";
import { getSetShift } from "./set-capos.js";
import { createHistory } from "./history.js";
import { createWritingMode } from "../../shared/ink/writing-bar.js";
import { findSubject, getSheet, setSheet } from "./subject.js";

/** Ce que le stylet écrit. */
export const NO_INK = "";
export const ANNOTATE = "annotate";
export const WRITE_CHORDS = "chords";

const KEY_NAME = /^([A-G][#b]?)\s*(\w*)/;
const DEFAULT_KEY = "D maj";

/** `target` : voir `findSubject`. `onChange` redessine la page ; `onRecord` suit chaque enregistrement. */
export function createEditor(target, isEditing, { onChange, onRecord }) {
  const findSubjectSheet = () => getSheet(findSubject(target));
  const history = createHistory(findSubjectSheet());
  const state = {
    isEditing,
    inkMode: NO_INK,
    /** Écrire ou découper, accords du bas repliés ou non. */
    writing: createWritingMode(),
    selection: null,
    span: null,
    lastPart: null,
    /** Découpage des mesures du prochain bloc ajouté. */
    blockSplit: [0],
    /** Dernier accord écrit, quand on est passé à la mesure suivante : voir `advance`. */
    written: null,
    /** Choix ouvert dans un panneau : `count`, `chord`, `bass`, ou rien. */
    choice: "",
    isTimingOpen: false,
    areBarToolsOpen: false,
    mustFocusChords: false,
  };

  const editor = {
    state,
    history,
    getSubject: () => findSubject(target),
    getSheet: findSubjectSheet,
    getElements: () => findSubjectSheet().e,
    findElement: (id) => editor.getElements().find((element) => element.id === id),
    getSelectedElement: () => state.selection && editor.findElement(state.selection.elementId),
    redraw: onChange,
    record,
    update,
    move,
    select,
    removeEmptyBlocks: cleanBlocks,

    // Mesure choisie
    getBar,
    setBar,
    setBarAt,
    goToBar,
    advance,
    getWritten,
    getChosenChord,

    // Accords : écrits tels qu'on les entend, montrés dans la position du capo
    showChord: (chord) => transpose(chord, -1, state.selection?.elementId),
    hearChord: (chord) => transpose(chord, 1, state.selection?.elementId),
    showChordIn: (elementId, chord) => transpose(chord, -1, elementId),
    hearChordIn: (elementId, chord) => transpose(chord, 1, elementId),
    getShift,
    getKey,
  };
  return editor;

  /** Écart entre les accords entendus et ceux à jouer (set-capos.js). */
  function getShift() {
    const { song, parts } = findSubject(target) || {};
    return parts ? getSetShift(parts, findSubjectSheet().e) : getCapoShift(song);
  }
  function transpose(chord, direction, elementId) {
    const { byElement, ...common } = getShift();
    const { semitones, spelling } = byElement?.[elementId] || common;
    return transposeChord(chord, direction * semitones, spelling);
  }

  /** Garde l'état actuel dans l'historique, et enregistre. */
  function record() {
    history.record(findSubjectSheet());
    saveData();
    onRecord();
  }

  function update() {
    record();
    onChange();
  }

  /** Annule (-1) ou rétablit (1). */
  function move(step) {
    const sheet = history.move(step);
    if (!sheet) return;
    setSheet(findSubject(target), sheet);
    keepValidSelection();
    Object.assign(state, { lastPart: null, written: null });
    saveData();
    onChange();
  }

  function keepValidSelection() {
    state.span = null;
    const { selection } = state;
    if (!selection) return;
    const element = editor.getSelectedElement();
    const isBar = selection.barIndex != null;
    if (!element || (isBar && !element.m?.[selection.barIndex])) state.selection = null;
    else if (isBar) selection.part = 0;
  }

  function select(selection) {
    Object.assign(state, { selection, span: null, choice: "", written: null });
    if (selection?.barIndex != null) state.lastPart = null;
    onChange();
  }

  function cleanBlocks() {
    if (!findSubject(target)) return;
    const sheet = findSubjectSheet();
    sheet.e = removeEmptyBlocks(sheet.e);
  }

  function getBar() {
    const { selection } = state;
    if (selection?.barIndex == null) return null;
    return editor.getSelectedElement()?.m?.[selection.barIndex] ?? null;
  }

  function setBar(bar) {
    setBarAt(state.selection, bar);
  }
  function setBarAt({ elementId, barIndex }, bar) {
    editor.findElement(elementId).m[barIndex] = bar;
  }

  /** `step` : 1 pour la mesure suivante, -1 pour la précédente. */
  function goToBar(step) {
    const target = findNeighbour(step);
    if (target) select({ ...target, part: 0 });
  }

  /** Mesure remplie : on écrit la suivante, et le dernier accord peut encore être changé. */
  function advance(part) {
    const next = findNeighbour(1);
    if (!next) return;
    const { elementId, barIndex } = state.selection;
    state.selection = { ...next, part: 0 };
    state.lastPart = null;
    state.written = { elementId, barIndex, part, next: JSON.stringify(next) };
  }

  /** `{ elementId, barIndex, part, bar }`, tant que l'on n'a rien choisi ni écrit d'autre. */
  function getWritten() {
    const { written, selection, lastPart } = state;
    if (!written || !selection || lastPart != null) return null;
    const { elementId, barIndex } = selection;
    const bar = editor.findElement(written.elementId)?.m?.[written.barIndex];
    const isNext = written.next === JSON.stringify({ elementId, barIndex });
    return isNext && bar?.length ? { ...written, bar } : null;
  }

  function findNeighbour(step) {
    const { elementId, barIndex } = state.selection;
    const bars = listBars(editor.getElements());
    const position = bars.findIndex(
      (bar) => bar.elementId === elementId && bar.barIndex === barIndex,
    );
    const target = bars[position + step];
    return target && { elementId: target.elementId, barIndex: target.barIndex };
  }

  /** Accord à modifier : le dernier écrit, sinon celui de la case choisie. */
  function getChosenChord() {
    const written = getWritten();
    if (written) {
      const { bar, part, elementId, barIndex } = written;
      const chord = bar[getBeatIndex(bar, part)];
      return isPlayedChord(chord) ? { part, chord, elementId, barIndex } : null;
    }
    const bar = getBar();
    if (!bar?.length) return null;
    const { lastPart, selection } = state;
    const hasLast = lastPart != null && bar[getBeatIndex(bar, lastPart)];
    const part = hasLast ? lastPart : selection.part;
    const chord = bar[getBeatIndex(bar, part)];
    const { elementId, barIndex } = selection;
    return isPlayedChord(chord) ? { part, chord, elementId, barIndex } : null;
  }

  /** Tonalité des accords proposés, comme « E dor ». */
  function getKey() {
    const chosenKey = findSubjectSheet().key;
    if (chosenKey) return chosenKey;
    const match = KEY_NAME.exec(findSubject(target).keys.find(isKnownKey) || "");
    if (!match) return DEFAULT_KEY;
    const [, tonic, mode] = match;
    const usualMode = { "": "maj", m: "min" }[mode] || mode.slice(0, 3).toLowerCase();
    return `${tonic} ${usualMode}`;
  }
}
