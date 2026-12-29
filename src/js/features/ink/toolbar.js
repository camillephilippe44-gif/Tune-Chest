/** Barre d'outils sous la partition annotée : couleurs, épaisseur, gomme, défaire, tout effacer. */
import { setCssVariables, updateCssVariables } from "../../shared/dom.js";
import { INK_COLORS } from "../../shared/ink/known-pen.js";
import { confirmAction, findTune, saveData } from "../../bridges/common.js";
import { changePen, DEFAULT_WIDTH, pen } from "./pen.js";
import { findLayerToUndo } from "./state.js";
import { render } from "./templates.js";
import { setTraces } from "./writing.js";

const THINNEST = 1;
const PREVIEW_RATIO = 0.7;

/** `layers` : traits concernés par « défaire » et « tout effacer ». `onChange` redessine. */
export function createToolbar(tuneId, layers, { onChange, onDone }) {
  const { refs } = render("toolbar");
  const colorButtons = INK_COLORS.map((color) => createColorButton(color, showPen));
  refs.colors.replaceWith(...colorButtons.map(({ button }) => button));
  showPen();

  refs.color.addEventListener("input", () => {
    changePen({ color: refs.color.value, isErasing: false });
    showPen();
  });
  refs.width.dataset.origin = DEFAULT_WIDTH;
  refs.width.addEventListener("input", () => {
    changePen({ width: Number(refs.width.value) });
    showPen();
  });
  refs.eraser.addEventListener("click", () => {
    pen.isErasing = !pen.isErasing;
    showPen();
  });
  refs.undo.addEventListener("click", () => {
    const tune = findTune(tuneId);
    const layer = findLayerToUndo(tune, layers);
    if (!layer) return;
    setTraces(tune, layer, tune[layer].slice(0, -1));
    saveData();
    onChange();
  });
  refs.clear.addEventListener("click", async () => {
    const question = `Effacer les annotations de « ${findTune(tuneId).title} » ?`;
    if (!(await confirmAction(question))) return;
    for (const layer of layers) setTraces(findTune(tuneId), layer, []);
    saveData();
    onChange();
  });
  refs.done.addEventListener("click", onDone);
  return refs.toolbar;

  function showPen() {
    const { color, width, isErasing } = pen;
    const isCustom = !INK_COLORS.includes(color);
    for (const { button, inkColor } of colorButtons) {
      button.classList.toggle("on", !isErasing && inkColor === color);
    }
    refs.customColor.classList.toggle("on", !isErasing && isCustom);
    updateCssVariables(refs.customColor, { "--c": isCustom ? color : "" });
    refs.color.value = color;
    refs.width.value = width;
    refs.eraser.classList.toggle("p", isErasing);
    refs.sample.setAttribute("stroke", color);
    refs.sample.setAttribute("stroke-width", Math.max(THINNEST, width * PREVIEW_RATIO));
  }
}

function createColorButton(inkColor, onChange) {
  const { button } = render("color").refs;
  setCssVariables(button, { "--c": inkColor });
  button.addEventListener("click", () => {
    changePen({ color: inkColor, isErasing: false });
    onChange();
  });
  return { button, inkColor };
}
