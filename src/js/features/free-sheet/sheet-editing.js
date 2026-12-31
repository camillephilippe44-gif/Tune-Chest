/** Toucher la feuille pour choisir une mesure, une ligne ou un diagramme, et taper les textes. */
import { saveData } from "../../bridges/common.js";
import { areCellsSlanted, findTouchedPlace, isCounterclockwise } from "../../bridges/sheet.js";
import { watchBarPress } from "../../shared/bar-press.js";
import { watchSplitPen } from "../../shared/ink/split-pen.js";
import { listParts } from "../../shared/music/bar-places.js";
import { clearBars, drawBar } from "./bar-actions.js";
import { listSpan, setSpan } from "./bar-span.js";
import { ANNOTATE, WRITE_CHORDS } from "./editor.js";
import { mountFloatingColors } from "./element-color.js";
import { BARS, countLines, countRows } from "./elements.js";
import { writeScoreBlock } from "./score-editing.js";
import { findMark, REPEAT_TWICE, REPEATS, setMark } from "./right-marks.js";

const FIELDS = "input, textarea";

export const readPlace = (cell) => ({
  elementId: cell.closest(".free-item").dataset.element,
  barIndex: Number(cell.dataset.bar),
});

/** Un appui long sur une mesure choisit plusieurs mesures : on glisse, ou on touche la dernière. */
export function watchSpan(root, editor) {
  const { state } = editor;
  watchBarPress(root, {
    canPress: ({ target, pointerType }) =>
      state.isEditing &&
      state.inkMode !== ANNOTATE &&
      (pointerType === "touch" || !target.closest("input")),
    onChoose(first, last) {
      setSpan(editor, readPlace(first), readPlace(last));
      const chosen = listSpan(editor.getElements(), state.span);
      for (const cell of root.querySelectorAll(".is-bars [data-bar]")) {
        const { elementId, barIndex } = readPlace(cell);
        const isChosen = chosen.some(
          (place) => place.elementId === elementId && place.barIndex === barIndex,
        );
        cell.classList.toggle("is-selected", isChosen);
      }
    },
    onEnd: editor.redraw,
  });
}

/**
 * Un trait au stylet dans une mesure la découpe, un griffonnage enlève un trait ou un accord ; pas
 * pendant qu'on annote. En écrivant les accords : seulement avec « Découper ».
 */
export function watchDrawnSplits(root, editor) {
  watchSplitPen(root, {
    readBar(cell) {
      const { isEditing, inkMode, writing } = editor.state;
      const canCut = !inkMode || (inkMode === WRITE_CHORDS && writing.isCutting);
      if (!isEditing || !canCut) return null;
      const { elementId, barIndex } = readPlace(cell);
      return {
        key: `${elementId}/${barIndex}`,
        bar: editor.findElement(elementId).m[barIndex],
        isCounterclockwise: isCounterclockwise(),
        isSlanted: areCellsSlanted(),
      };
    },
    onSplit: (cell, bar) => drawBar(editor, readPlace(cell), bar),
    onClear: (cells) => clearBars(editor, cells.map(readPlace)),
  });
}

/** `leaveSelection` : on commence à taper dans un texte. */
export function mountSheetEditing(body, editor, leaveSelection) {
  const { state } = editor;
  body.addEventListener("click", (event) => {
    const { target } = event;
    const item = target.closest(".free-item");
    const elementId = item?.dataset.element;
    const bar = target.closest("[data-bar]");
    // On écrit les accords au stylet : le doigt choisit encore les mesures.
    if (state.inkMode === ANNOTATE) return;
    if (state.inkMode && !bar) {
      if (state.selection && !target.closest(`${FIELDS}, button`)) editor.select(null);
      return;
    }
    if (bar && state.span) {
      setSpan(editor, state.span.anchor, readPlace(bar));
      editor.redraw();
      return;
    }
    const diagram = target.closest("[data-diagram]");
    const mark = target.closest("[data-mark]");
    const handle = target.closest("button.free-handle");
    const score = target.closest(".free-score");
    if (bar) selectBar(elementId, bar, event);
    else if (diagram) selectDiagram(elementId, diagram.dataset.diagram);
    else if (mark) selectMark(elementId, Number(mark.dataset.mark));
    else if (score) writeScoreBlock(editor, elementId);
    else if (handle) selectRow(elementId, handle, event);
    else if (state.selection && !target.closest(`${FIELDS}, button`)) editor.select(null);
  });
  for (const field of body.querySelectorAll(".free-item :is(input, textarea)")) mountText(field);

  function mountText(field) {
    const item = field.closest(".free-item");
    const { element: elementId } = item.dataset;
    const getElement = () => editor.findElement(elementId);
    mountFloatingColors(field, item, { getElement, onChange: editor.record });
    field.addEventListener("focus", leaveSelection);
    field.addEventListener("input", () => {
      getElement().tx = field.value;
      if (field.tagName === "TEXTAREA") field.rows = countLines(field.value);
      saveData();
    });
    field.addEventListener("change", editor.record);
  }

  function selectBar(elementId, cell, event) {
    const barIndex = Number(cell.dataset.bar);
    const bar = editor.findElement(elementId).m[barIndex];
    const { selection } = state;
    const isSame = selection?.elementId === elementId && selection.barIndex === barIndex;
    const isEmpty = listParts(bar).every(({ chord }) => !chord);
    const part = !isSame && isEmpty ? 0 : findTouchedPlace(bar, cell, event);
    editor.select({ elementId, barIndex, part });
  }

  function selectDiagram(elementId, diagramId) {
    const isSame = state.selection?.diagramId === diagramId;
    editor.select(isSame ? { elementId } : { elementId, diagramId });
  }

  /**
   * Une ligne sans rien à droite : le premier toucher écrit « ×2 ». Retoucher un « ×2 » choisi
   * l'enlève ; un texte écrit à la main reste, et le panneau se ferme.
   */
  function selectMark(elementId, row) {
    const element = editor.findElement(elementId);
    const { selection } = state;
    const mark = findMark(element, row);
    const isSame = selection?.elementId === elementId && selection.isMark && selection.row === row;
    if (!mark) write(REPEAT_TWICE, { elementId, row, isMark: true });
    else if (!isSame) editor.select({ elementId, row, isMark: true });
    else if (REPEATS.includes(mark.text)) write("", null);
    else editor.select(null);

    function write(text, newSelection) {
      setMark(element, row, text);
      Object.assign(state, { selection: newSelection, choice: "" });
      editor.update();
    }
  }

  /** La poignée d'une suite de mesures choisit la ligne touchée ; la retoucher ferme le panneau. */
  function selectRow(elementId, handle, { clientY }) {
    const element = editor.findElement(elementId);
    const rowCount = element.k === BARS ? countRows(element) : 1;
    const { top, height } = handle.getBoundingClientRect();
    const touched = clientY ? Math.floor(((clientY - top) / height) * rowCount) : 0;
    const row = Math.max(0, Math.min(rowCount - 1, touched));
    const { selection } = state;
    const isSame =
      selection?.elementId === elementId &&
      selection.barIndex == null &&
      (selection.row || 0) === row;
    editor.select(isSame ? null : { elementId, row });
  }
}
