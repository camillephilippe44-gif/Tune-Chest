/** Dessine un diagramme d'accord : cordes, cases, doigts et barré. */
import { getFingerLabel, getFingering } from "./finger-store.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const FRET_COUNT = 5;
const FRET_HEIGHT = 10;
const LEFT = 12;
const TOP = 26;
const HEIGHT = 90;

function createSvg(name, attributes, text) {
  const element = document.createElementNS(SVG_NAMESPACE, name);
  for (const [attribute, value] of Object.entries(attributes)) {
    element.setAttribute(attribute, value);
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

const createText = (text, x, y, size, attributes = {}) =>
  createSvg(
    "text",
    { x, y, "text-anchor": "middle", "font-size": size, fill: "currentColor", ...attributes },
    text,
  );

function createLine(x1, y1, x2, y2, width, attributes = {}) {
  const position = { x1, y1, x2, y2 };
  return createSvg("line", {
    ...position,
    stroke: "currentColor",
    "stroke-width": width,
    ...attributes,
  });
}

/** Première case dessinée : 1 tant que la position tient dans les quatre premières. */
function getFirstFret(frets) {
  const fretted = frets.filter((fret) => fret > 0);
  if (!fretted.length || Math.max(...fretted) <= 4) return 1;
  return Math.min(...fretted);
}

/** Rend l'élément `svg` d'une position, avec le nom de l'accord au-dessus. */
export function drawChord(name, frets) {
  const lastString = frets.length - 1;
  const stringGap = frets.length === 4 ? 13 : 8;
  const layout = {
    frets,
    firstFret: getFirstFret(frets),
    ...getFingering(frets),
    getX: (string) => LEFT + string * stringGap,
    getY: (row) => TOP + row * FRET_HEIGHT,
  };
  const width = 22 + lastString * stringGap;
  const svg = createSvg("svg", {
    viewBox: `0 0 ${width} ${HEIGHT}`,
    width,
    height: HEIGHT,
    "aria-label": name,
  });
  svg.append(
    createText(name, width / 2, 11, 12, { "font-weight": 700 }),
    ...drawNeck(layout),
    ...drawBarre(layout),
    ...frets.map((fret, string) => drawNote(layout, fret, string)).filter(Boolean),
    ...drawFingers(layout),
  );
  return svg;
}

function drawNeck({ frets, firstFret, getX, getY }) {
  const right = getX(frets.length - 1);
  const strings = frets.map((_, string) =>
    createLine(getX(string), getY(0), getX(string), getY(FRET_COUNT), 0.7),
  );
  const rows = Array.from({ length: FRET_COUNT + 1 }, (_, row) => {
    const isNut = row === 0 && firstFret === 1;
    return createLine(getX(0), getY(row), right, getY(row), isNut ? 2.6 : 0.7);
  });
  if (firstFret === 1) return [...strings, ...rows];
  const position = createText(firstFret, getX(0) - 4, getY(0) + 7.5, 7.5, { "text-anchor": "end" });
  return [...strings, ...rows, position];
}

function drawBarre({ barre, firstFret, getX, getY }) {
  if (!barre) return [];
  const y = getY(barre.fret - firstFret) + 5;
  return [createLine(getX(barre.from), y, getX(barre.to), y, 5, { "stroke-linecap": "round" })];
}

function drawNote({ barre, firstFret, getX, getY }, fret, string) {
  const cx = getX(string);
  if (fret < 0) return createText("×", cx, 22.5, 8);
  if (fret === 0) {
    const outline = { fill: "none", stroke: "currentColor", "stroke-width": 0.9 };
    return createSvg("circle", { cx, cy: 19.5, r: 2.3, ...outline });
  }
  const row = fret - firstFret;
  if (row >= FRET_COUNT || fret === barre?.fret) return null;
  return createSvg("circle", { cx, cy: getY(row) + 5, r: 2.9, fill: "currentColor" });
}

function drawFingers({ fingers, getX, getY }) {
  const y = getY(FRET_COUNT) + 8;
  return fingers.flatMap((finger, string) =>
    finger ? [createText(getFingerLabel(finger), getX(string), y, 6.5)] : [],
  );
}
