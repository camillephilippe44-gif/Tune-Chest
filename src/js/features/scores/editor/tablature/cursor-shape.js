/** Cadre bleu du curseur, dessiné dans la partition : il défile et grandit avec elle. */
const SVG = "http://www.w3.org/2000/svg";
const CURSOR = ".tab-cursor";
const HEIGHT_RATIO = 1.1;
const WIDTH_RATIO = 1.5;
/** Place de la note à ajouter, après celle qui est choisie. */
const NEXT_NOTE_RATIO = 2;
const CORNER = 2;

/** `place` : `{ x, y, gap }` à l'écran (staves.js), ou `null` pour enlever le curseur. */
export function drawCursor(paper, place, { isAdding = false } = {}) {
  paper.querySelector(CURSOR)?.remove();
  const drawing = paper.querySelector("svg");
  if (!place || !drawing) return;
  const { left, top, width: shownWidth } = drawing.getBoundingClientRect();
  if (!shownWidth) return;
  const view = drawing.viewBox?.baseVal;
  const hasView = Boolean(view?.width);
  const ratio = (hasView ? view.width : drawing.width.baseVal.value) / shownWidth;
  const gap = place.gap * ratio;
  const width = gap * WIDTH_RATIO;
  const height = gap * HEIGHT_RATIO;
  const x =
    (place.x - left) * ratio + (hasView ? view.x : 0) + (isAdding ? NEXT_NOTE_RATIO * gap : 0);
  const y = (place.y - top) * ratio + (hasView ? view.y : 0);
  const shape = document.createElementNS(SVG, "rect");
  const attributes = { x: x - width / 2, y: y - height / 2, width, height, rx: CORNER };
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
  shape.setAttribute("class", `tab-cursor tablature-extra${isAdding ? " is-adding" : ""}`);
  drawing.append(shape);
}
