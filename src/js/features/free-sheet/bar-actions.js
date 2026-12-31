/** Ce qu'on fait à la mesure choisie. */
import { notify, toast, translate } from "../../bridges/common.js";
import { getCopiedBars, playChord, readTypedChords, setCopiedBars } from "../../bridges/sheet.js";
import { stripChordTiming } from "../../shared/chord-timing.js";
import { copyData } from "../../shared/lists.js";
import { toggleAccidental } from "../../shared/music/accidentals.js";
import {
  eraseChord,
  findFirstEmptyPart,
  findNextPart,
  getBeatIndex,
  getPartAt,
  isPlayedChord,
  readChord,
  setChord,
  splitBar,
  typeIntoBar,
  writeChordName,
} from "../../shared/music/bar-places.js";
import { removeElement } from "./element-actions.js";
import { listBars, MAX_BARS, setOffset } from "./elements.js";
import { moveChord, moveChordTo } from "./timing.js";

const MAX_TYPED_CHORDS = 4;

/** Écrit un accord dans la case choisie, et passe à la suivante ; remplie, à la mesure d'après. */
export function writeChord(editor, chord) {
  const { state } = editor;
  const { selection } = state;
  const bar = editor.getBar();
  const beat = getBeatIndex(bar, selection.part);
  const filled = setChord(bar, selection.part, chord);
  editor.setBar(filled);
  moveOn(editor, beat);
  state.choice = "";
  if (isPlayedChord(chord)) playChord(chord);
  editor.update();
}

/** Après l'accord écrit à ce temps : la prochaine place vide, sinon la mesure suivante. */
export function moveOn(editor, beat) {
  const { state } = editor;
  const bar = editor.getBar();
  state.lastPart = getPartAt(bar, beat);
  const nextPart = findNextPart(bar, beat);
  if (nextPart >= 0) state.selection.part = nextPart;
  else if (!state.isTimingOpen) editor.advance(state.lastPart);
}

/** `change` reçoit et rend `{ root, quality, bass }`. */
export function changeChord(editor, change) {
  const target = editor.getChosenChord();
  if (!target) {
    notify("Touche d’abord un accord, puis son type.");
    return;
  }
  const chord = readChord(target.chord);
  if (!chord) return;
  replaceChord(editor, target, writeChordName(change(chord)) + chord.timing);
}

function replaceChord(editor, target, chord) {
  const bar = editor.findElement(target.elementId).m[target.barIndex];
  editor.setBarAt(target, setChord(bar, target.part, chord));
  playChord(stripChordTiming(chord));
  editor.update();
}

/** Dièse ou bémol, sur l'accord tel qu'il se lit avec le capo. */
export function changeAccidental(editor, accidental) {
  const target = editor.getChosenChord();
  if (!target) {
    notify("Touche d’abord un accord, puis son type.");
    return;
  }
  const { elementId, chord } = target;
  const shown = toggleAccidental(editor.showChordIn(elementId, chord), accidental);
  replaceChord(editor, target, editor.hearChordIn(elementId, shown));
}

/** `change` reçoit et rend l'accord écrit, avec ses signes. */
export function changeColor(editor, change) {
  const target = editor.getChosenChord();
  if (!target) return;
  const bar = editor.findElement(target.elementId).m[target.barIndex];
  editor.setBarAt(target, setChord(bar, target.part, change(target.chord)));
  editor.state.choice = "";
  editor.update();
}

export function applySplit(editor, beats) {
  const { bar, part, lastPart } = splitBar(editor.getBar(), beats);
  editor.setBar(bar);
  editor.state.selection.part = part;
  editor.state.lastPart = lastPart;
  editor.state.written = null;
  editor.update();
}

/**
 * Mesure découpée à la main. Si une mesure était choisie, c'est maintenant celle-ci, prête à écrire
 * dans sa première place vide ; sinon rien ne s'ouvre : la feuille ne bouge pas entre deux traits.
 */
export function drawBar(editor, place, bar) {
  editor.setBarAt(place, bar);
  const isWriting = editor.state.selection?.barIndex != null;
  const selection = isWriting ? { ...place, part: findFirstEmptyPart(bar) } : null;
  Object.assign(editor.state, { selection, span: null });
  Object.assign(editor.state, { lastPart: null, written: null, choice: "" });
  editor.update();
}

/** Mesures griffonnées ensemble : accords et découpages s'en vont, en une seule étape. */
export function clearBars(editor, places) {
  for (const place of places) editor.setBarAt(place, []);
  const isWriting = editor.state.selection?.barIndex != null;
  const selection = isWriting ? { ...places[0], part: 0 } : null;
  Object.assign(editor.state, { selection, span: null });
  Object.assign(editor.state, { lastPart: null, written: null, choice: "" });
  editor.update();
}

/** Revient au dernier accord écrit, si l'on était passé à la mesure suivante. */
export function returnToWritten({ state, getWritten }) {
  const written = getWritten();
  if (!written) return;
  const { elementId, barIndex, part } = written;
  Object.assign(state, { selection: { elementId, barIndex, part }, lastPart: part, written: null });
}

export function eraseSelectedChord(editor) {
  const { state } = editor;
  returnToWritten(editor);
  const current = editor.getBar();
  if (!current?.length) return;
  const { bar, part } = eraseChord(current, state.selection.part, state.lastPart);
  editor.setBar(bar);
  state.selection.part = part;
  state.lastPart = null;
  editor.update();
}

/** Accords tapés au clavier : « D G » remplit la mesure. */
export function typeChords(editor, text) {
  if (!editor.getBar()) return;
  const chords = readTypedChords(text).slice(0, MAX_TYPED_CHORDS);
  editor.setBar(typeIntoBar(editor.getBar(), chords.map(editor.hearChord)));
  editor.state.selection.part = 0;
  editor.state.lastPart = null;
}

// Accords placés sur les croches
/** Comme l'accord choisi, mais un silence peut aussi être déplacé. */
export function getTimedChord(editor) {
  const target = editor.getChosenChord();
  if (target) return target;
  const { part } = editor.state.selection;
  const bar = editor.getBar();
  const chord = bar[getBeatIndex(bar, part)];
  return chord && chord !== "%" ? { part, chord } : null;
}

function changeTiming(editor, change) {
  const target = getTimedChord(editor);
  if (!target) return;
  const bar = editor.getBar();
  const index = getBeatIndex(bar, target.part);
  editor.setBar(setChord(bar, target.part, change(target.chord, index, bar.length)));
  editor.update();
}

export const placeChordOn = (editor, eighth, meter) =>
  changeTiming(editor, (chord, index, count) =>
    moveChordTo(chord, eighth, { index, count, meter }),
  );
export const shiftChosenChord = (editor, { eighths = 0, beats = 0 }) =>
  changeTiming(editor, (chord) =>
    moveChord(chord, (shift) => ({ eighths: shift.eighths + eighths, beats: shift.beats + beats })),
  );
export const resetTiming = (editor) =>
  changeTiming(editor, (chord) => moveChord(chord, () => ({ eighths: 0, beats: 0 })));

// Copier, coller, insérer, enlever
export function copyBar(editor) {
  setCopiedBars([copyData(editor.getBar())]);
  toast("📋 Mesure copiée", "Touche une autre mesure puis « Coller ».");
  editor.redraw();
}

export function copyBlock(editor) {
  const { m: bars } = editor.getSelectedElement();
  setCopiedBars(copyData(bars));
  toast(`📋 ${bars.length} ${translate("mesures copiées")}`, "");
  editor.redraw();
}

function changeBars(editor, change) {
  const element = editor.getSelectedElement();
  change(element.m, editor.state.selection.barIndex);
  setOffset(element, element.of || 0);
  editor.state.lastPart = null;
  editor.update();
}

export function pasteBars(editor) {
  const copies = copyData(getCopiedBars());
  if (!copies.length) return;
  changeBars(editor, (bars, start) => {
    copies.forEach((bar, position) => {
      if (start + position < bars.length) bars[start + position] = bar;
      else if (bars.length < MAX_BARS) bars.push(bar);
    });
  });
}

export function copyPreviousBar(editor) {
  const { elementId, barIndex } = editor.state.selection;
  const allBars = listBars(editor.getElements());
  const position = allBars.findIndex(
    (bar) => bar.elementId === elementId && bar.barIndex === barIndex,
  );
  const previous = allBars[position - 1];
  if (!previous) {
    notify("Pas de mesure avant celle-ci.");
    return;
  }
  const copy = copyData(editor.findElement(previous.elementId).m[previous.barIndex]);
  changeBars(editor, (bars, index) => (bars[index] = copy));
}

export const clearBar = (editor) => changeBars(editor, (bars, index) => (bars[index] = []));

export function insertBar(editor) {
  if (editor.getSelectedElement().m.length >= MAX_BARS) return;
  changeBars(editor, (bars, index) => {
    bars.splice(index + 1, 0, []);
    selectBar(editor, index + 1);
  });
}

/** Supprime la mesure choisie ; le bloc aussi s'il n'en avait qu'une. */
export function removeBar(editor) {
  if (editor.getSelectedElement().m.length < 2) {
    removeElement(editor);
    return;
  }
  changeBars(editor, (bars, index) => {
    bars.splice(index, 1);
    selectBar(editor, Math.min(index, bars.length - 1));
  });
}

function selectBar(editor, barIndex) {
  const { elementId } = editor.state.selection;
  editor.state.selection = { elementId, barIndex, part: 0 };
}
