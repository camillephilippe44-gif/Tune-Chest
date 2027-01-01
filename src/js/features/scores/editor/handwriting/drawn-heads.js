/** Notes mises au propre dès que le stylet se lève, avant d'entrer dans la partition. */
const SVG = "http://www.w3.org/2000/svg";
/** Tailles en interlignes. */
const HEAD = { rx: 0.66, ry: 0.45 };
const RING = { rx: 0.58, ry: 0.36, "stroke-width": 0.18 };
const LEAN = -20;
const LEDGER = { reach: 1.05, width: 0.12 };
const BOTTOM_LINE = 4;

/** La place en largeur est en pixels ; la hauteur, en interlignes depuis la ligne du haut. */
export function drawHead({ x, y, isFilled }, { top, gap }) {
  const layer = create("svg", { class: "written-ink" });
  const place = create("g", { transform: `translate(${x} ${top}) scale(${gap})` });
  const head = create("ellipse", {
    ...(isFilled ? HEAD : RING),
    class: isFilled ? "drawn-head" : "drawn-head is-hollow",
    transform: `translate(0 ${y}) rotate(${LEAN})`,
  });
  place.append(...listLedgers(y).map(drawLedger), head);
  layer.append(place);
  document.body.append(layer);
  return layer;
}

/** Petites lignes des notes écrites au-dessus ou au-dessous de la portée. */
function listLedgers(y) {
  const lines = [];
  for (let line = -1; line >= y; line--) lines.push(line);
  for (let line = BOTTOM_LINE + 1; line <= y; line++) lines.push(line);
  return lines;
}
const drawLedger = (y) =>
  create("line", {
    class: "drawn-ledger",
    x1: -LEDGER.reach,
    x2: LEDGER.reach,
    y1: y,
    y2: y,
    "stroke-width": LEDGER.width,
  });

function create(name, attributes) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}
