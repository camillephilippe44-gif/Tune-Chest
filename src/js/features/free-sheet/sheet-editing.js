/** Toucher la feuille pour choisir une mesure, une ligne ou un diagramme, et taper les textes. */
import { saveData } from "../../shared/legacy.js";
import { areCellsSlanted, describeSplit } from "../../shared/legacy-sheet.js";
import { listParts } from "./bars.js";
import { BARS, countLines, countRows } from "./elements.js";

const FIELDS = "input, textarea";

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
    const handle = target.closest("button.free-handle");
    if (bar) selectBar(elementId, bar, event);
    else if (diagram) selectDiagram(elementId, diagram.dataset.diagram);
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
    const part = !isSame && isEmpty ? 0 : findTouchedPart(bar, cell, event);
    editor.select({ elementId, barIndex, part });
  }

  function selectDiagram(elementId, diagramId) {
    const isSame = state.selection?.diagramId === diagramId;
    editor.select(isSame ? { elementId } : { elementId, diagramId });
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

/** Place de l'accord le plus proche du doigt. */
function findTouchedPart(bar, cell, { clientX, clientY }) {
  const { left, top, width, height } = cell.getBoundingClientRect();
  const across = (clientX - left) / width;
  const parts = listParts(bar);
  if (!areCellsSlanted()) {
    const beats = across * parts.reduce((sum, { length }) => sum + length, 0);
    let start = 0;
    return parts.reduce((touched, { length }, index) => {
      const isReached = beats >= start;
      start += length;
      return isReached ? index : touched;
    }, 0);
  }
  const x = across * 2 - 1;
  const y = 1 - ((clientY - top) / height) * 2;
  const { areas } = describeSplit(bar);
  const distances = parts.map((_, index) => {
    const [areaLeft, bottom, right, areaTop] = areas[index];
    return Math.hypot(x - (areaLeft + right) / 2, y - (bottom + areaTop) / 2);
  });
  return distances.indexOf(Math.min(...distances));
}
