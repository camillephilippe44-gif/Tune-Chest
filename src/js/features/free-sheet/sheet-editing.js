/** Toucher la feuille pour choisir une mesure, une ligne ou un diagramme, et taper les textes. */
import { saveData } from "../../bridges/common.js";
import { findTouchedPlace, isCounterclockwise } from "../../bridges/sheet.js";
import { watchSplitPen } from "../../shared/ink/split-pen.js";
import { listParts } from "../../shared/music/bar-places.js";
import { drawBar } from "./bar-actions.js";
import { BARS, countLines, countRows } from "./elements.js";
import { findMark, REPEAT_TWICE, setMark } from "./right-marks.js";

const FIELDS = "input, textarea";

/** Un trait au stylet dans une mesure la découpe ; pas pendant qu'on annote ou qu'on écrit. */
export function watchDrawnSplits(root, editor) {
  const readPlace = (cell) => ({
    elementId: cell.closest(".free-item").dataset.element,
    barIndex: Number(cell.dataset.bar),
  });
  watchSplitPen(root, {
    readBar(cell) {
      const { isEditing, inkMode } = editor.state;
      if (!isEditing || inkMode) return null;
      const { elementId, barIndex } = readPlace(cell);
      return {
        key: `${elementId}/${barIndex}`,
        bar: editor.findElement(elementId).m[barIndex],
        isCounterclockwise: isCounterclockwise(),
      };
    },
    onSplit: (cell, bar) => drawBar(editor, readPlace(cell), bar),
  });
}

/** `leaveSelection` : on commence à taper dans un texte. */
export function mountSheetEditing(body, editor, leaveSelection) {
  const { state } = editor;
  body.addEventListener("click", (event) => {
    if (state.inkMode) return;
    const { target } = event;
    const item = target.closest(".free-item");
    const elementId = item?.dataset.element;
    const bar = target.closest("[data-bar]");
    const diagram = target.closest("[data-diagram]");
    const mark = target.closest("[data-mark]");
    const handle = target.closest("button.free-handle");
    if (bar) selectBar(elementId, bar, event);
    else if (diagram) selectDiagram(elementId, diagram.dataset.diagram);
    else if (mark) selectMark(elementId, Number(mark.dataset.mark));
    else if (handle) selectRow(elementId, handle, event);
    else if (state.selection && !target.closest(`${FIELDS}, button`)) editor.select(null);
  });
  for (const field of body.querySelectorAll(".free-item :is(input, textarea)")) mountText(field);

  function mountText(field) {
    const { element: elementId } = field.closest(".free-item").dataset;
    field.addEventListener("focus", leaveSelection);
    field.addEventListener("input", () => {
      editor.findElement(elementId).tx = field.value;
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

  /** Une ligne sans rien à droite : le premier toucher écrit « ×2 ». */
  function selectMark(elementId, row) {
    const element = editor.findElement(elementId);
    const { selection } = state;
    const isNew = !findMark(element, row);
    const isSame =
      selection?.elementId === elementId &&
      selection.barIndex == null &&
      (selection.row || 0) === row;
    if (isNew) {
      setMark(element, row, REPEAT_TWICE);
      Object.assign(state, { selection: { elementId, row }, choice: "" });
      editor.update();
    } else editor.select(isSame ? null : { elementId, row });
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
