/** Outils de la mesure choisie qui passent par une sélection de plusieurs mesures (bar-span.js). */
import { cutSpan, duplicateSpan, setSpan } from "./bar-span.js";
import { last } from "../../shared/lists.js";
import { listBars } from "./elements.js";

function chooseCurrent(editor) {
  const { elementId, barIndex } = editor.state.selection;
  const place = { elementId, barIndex };
  setSpan(editor, place, place);
}

export function cutBar(editor) {
  chooseCurrent(editor);
  cutSpan(editor);
}

export function duplicateBar(editor) {
  chooseCurrent(editor);
  duplicateSpan(editor);
}

/** Toucher ensuite une autre mesure agrandit la sélection. */
export function selectUpTo(editor) {
  chooseCurrent(editor);
  editor.redraw();
}

export function selectBlock(editor) {
  const { id: elementId, m: bars } = editor.getSelectedElement();
  setSpan(editor, { elementId, barIndex: 0 }, { elementId, barIndex: bars.length - 1 });
  editor.redraw();
}

export function selectAll(editor) {
  const bars = listBars(editor.getElements());
  setSpan(editor, bars[0], last(bars));
  editor.redraw();
}
