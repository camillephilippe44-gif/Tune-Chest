/** Déplace le dessin des notes sous le doigt, et montre par une flèche bleue où elles iront. */
import { setCssVariables } from "../../../../shared/dom.js";
import { render } from "../templates.js";

const FADED = "0.45";
const CARET_GAP = 4;
const CARET_TOP = 22;
const CARET_EXTRA_HEIGHT = 30;

export function moveShapes(shapes, x, y) {
  for (const shape of shapes) {
    shape.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
  }
}
export function fadeShapes(shapes) {
  for (const shape of shapes) shape.setAttribute("opacity", FADED);
}
export function resetShapes(shapes) {
  for (const shape of shapes) {
    shape.removeAttribute("transform");
    shape.removeAttribute("opacity");
  }
}

export function createCaret() {
  const { caret } = render("drop-caret").refs;
  return {
    show(target) {
      if (!target) {
        caret.remove();
        return;
      }
      const { bounds, isAfter } = target;
      const height = Math.max(0, bounds.bottom - bounds.top) + CARET_EXTRA_HEIGHT;
      setCssVariables(caret, {
        "--x": `${isAfter ? bounds.right + CARET_GAP : bounds.left - CARET_GAP}px`,
        "--y": `${bounds.top - CARET_TOP}px`,
        "--height": `${height}px`,
      });
      if (!caret.isConnected) document.body.append(caret);
    },
    hide: () => caret.remove(),
  };
}
