/**
 * Écrire les accords au stylet dans les cases (shared/ink/chord-pen.js). Le doigt choisit la case,
 * comme d'habitude, et les accords du panneau restent disponibles. Chaque accord lu s'affiche tout
 * de suite ; le reste de la page attend que le stylet soit au repos.
 */
import {
  areCellsSlanted,
  findTouchedPlace,
  fitSlantedCells,
  isCounterclockwise,
  listUsualChords,
} from "../../bridges/sheet.js";
import { readChords } from "../../shared/ink/chord-reader/read-chords.js";
import { watchChordPen } from "../../shared/ink/chord-pen.js";
import { CONTINUES, findFirstEmptyPart, listParts } from "../../shared/music/bar-places.js";
import { getLastBeat, writeIntoBar } from "../../shared/music/handwritten-bar.js";
import { clearBars, moveOn } from "./bar-actions.js";
import { createBar } from "./bars-view.js";
import { WRITE_CHORDS } from "./editor.js";
import { readPlace } from "./sheet-editing.js";

/** Le stylet est au repos : le panneau peut changer. */
const RESTING_DELAY = 1100;

/** `refreshPanel` redessine le panneau du bas. Rend `finish()` : lire ce qui attend encore. */
export function watchHandwriting(root, editor, refreshPanel) {
  const { state } = editor;
  let restTimer;
  root.addEventListener("pointerdown", () => restTimer && whenResting(), true);

  return watchChordPen(root, {
    isActive: () =>
      state.isEditing && state.inkMode === WRITE_CHORDS && !state.writing.isCutting && !state.span,
    findPlace(cell, point) {
      const { element: elementId } = cell.closest(".free-item").dataset;
      const barIndex = Number(cell.dataset.bar);
      const bar = editor.findElement(elementId).m[barIndex];
      const isSplit = listParts(bar).length > 1;
      const part = isSplit ? findTouchedPlace(bar, cell, point) : 0;
      const barKey = `${elementId}/${barIndex}`;
      const cut = {
        key: barKey,
        bar,
        isCounterclockwise: isCounterclockwise(),
        isSlanted: areCellsSlanted(),
      };
      return { key: `${barKey}/${part}`, elementId, barIndex, part, bar, isSingle: isSplit, cut };
    },
    read(strokes, { elementId, isSingle }) {
      const usualChords = listUsualChords(editor.getKey()).map((chord) =>
        editor.showChordIn(elementId, chord),
      );
      return readChords(strokes, { usualChords, isSingle });
    },
    onWrite(place, chords) {
      const { elementId, bar, part } = place;
      const heard = chords.map((chord) =>
        chord === CONTINUES ? chord : editor.hearChordIn(elementId, chord),
      );
      const written = writeIntoBar(bar, part, heard);
      change(place, written);
      moveOn(editor, getLastBeat(written, part, heard.length));
      redrawCells();
    },
    onClear: (cells) => clearBars(editor, cells.map(readPlace)),
    onCut(place, bar) {
      change({ ...place, part: findFirstEmptyPart(bar) }, bar);
      redrawCells();
    },
  });

  function change({ elementId, barIndex, part }, bar) {
    const selection = { elementId, barIndex, part };
    Object.assign(state, { selection, lastPart: null, written: null, choice: "" });
    editor.setBar(bar);
    editor.record();
    whenResting();
  }

  function whenResting() {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      restTimer = null;
      if (root.isConnected && state.inkMode === WRITE_CHORDS) refreshPanel();
    }, RESTING_DELAY);
  }

  /** Les cases restent en place : seul leur contenu change. */
  function redrawCells() {
    const { byElement, ...common } = editor.getShift();
    const { selection } = state;
    for (const cell of root.querySelectorAll(".is-bars [data-bar]")) {
      const { element: elementId } = cell.closest(".free-item").dataset;
      const index = Number(cell.dataset.bar);
      const isChosen = selection?.elementId === elementId && selection.barIndex === index;
      const part = isChosen ? selection.part || 0 : null;
      const shift = byElement?.[elementId] || common;
      const drawn = createBar(editor.findElement(elementId).m[index], index, { ...shift, part });
      cell.classList.toggle("is-selected", isChosen);
      cell.replaceChildren(...drawn.childNodes);
    }
    fitSlantedCells(root);
  }
}
