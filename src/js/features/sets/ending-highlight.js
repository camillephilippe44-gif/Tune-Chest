/** Surligne en bleu, sur une partition dessinée, la fin particulière à la suite. */
import { listBars } from "./abc-text.js";

const SVG = "http://www.w3.org/2000/svg";
const NOTES = '[class*="abcjs-n"],[class*="abcjs-rest"],[class*="abcjs-bar"],[class*="abcjs-beam"]';
const BAR = '[class*="abcjs-bar"]';

/** `ending` : `{ lastBar, extra }`, voir ending.js. */
export function highlightEnding(element, { lastBar, extra }) {
  const svg = element.querySelector("svg");
  if (!svg?.getScreenCTM()) return;
  if (lastBar) highlightLastBar(svg, lastBar);
  if (extra) highlightLastLine(svg);
}

const isVisible = ({ width, height }) => width > 0 || height > 0;
const listBoxes = (elements) =>
  elements.map((element) => element.getBoundingClientRect()).filter(isVisible);

function getLine(element, missing) {
  const match = /abcjs-l(\d+)/.exec(element.getAttribute("class") || "");
  return match ? Number(match[1]) : missing;
}

/** Tout ce qui suit la barre d'avant la dernière mesure, ligne par ligne. */
function highlightLastBar(svg, lastBar) {
  const bars = [...svg.querySelectorAll(BAR)].filter((bar) => !bar.parentNode.closest(BAR));
  const start = bars[bars.length - 1 - Math.max(1, listBars(lastBar).length)];
  if (!start) return;
  start.classList.add("dbo");
  const startBox = start.getBoundingClientRect();
  const startLine = getLine(start, 0);
  const elements = [...svg.querySelectorAll(`${NOTES},[class*="abcjs-slur"]`)];
  const isAfterStart = (element) =>
    !start.contains(element) &&
    !element.contains(start) &&
    start.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING;
  const lines = new Set(elements.filter(isAfterStart).map((element) => getLine(element, 0)));

  for (const line of lines) {
    const onLine = elements.filter((element) => getLine(element, 0) === line);
    const highlighted = listBoxes(onLine.filter(isAfterStart));
    if (!highlighted.length) continue;
    const startsAtBar =
      line === startLine && highlighted.some(({ left }) => left >= startBox.right - 1);
    drawBackground(svg, highlighted, listBoxes(onLine), startsAtBar ? startBox.right : undefined);
  }
}

/** Les mesures ajoutées occupent la dernière ligne, seules. */
function highlightLastLine(svg) {
  const elements = [...svg.querySelectorAll(`${NOTES},[class*="abcjs-staff"]`)];
  const lastLine = Math.max(...elements.map((element) => getLine(element, -1)));
  const onLine = elements.filter((element) => getLine(element, -1) === lastLine);
  const isStaff = (element) => /abcjs-staff/.test(element.getAttribute("class"));
  const boxes = listBoxes(onLine);
  if (boxes.length) drawBackground(svg, listBoxes(onLine.filter((item) => !isStaff(item))), boxes);
}

/** Fond bleu : large comme `widthBoxes`, haut comme `heightBoxes` (coordonnées de l'écran). */
function drawBackground(svg, widthBoxes, heightBoxes, left) {
  const toSvg = svg.getScreenCTM().inverse();
  const convert = (x, y) => new DOMPoint(x, y).matrixTransform(toSvg);
  const topLeft = convert(
    left ?? Math.min(...widthBoxes.map((box) => box.left)) - 4,
    Math.min(...heightBoxes.map((box) => box.top)) - 3,
  );
  const bottomRight = convert(
    Math.max(...widthBoxes.map((box) => box.right)) + 4,
    Math.max(...heightBoxes.map((box) => box.bottom)) + 3,
  );
  const background = document.createElementNS(SVG, "rect");
  background.setAttribute("class", "ending-background");
  background.setAttribute("x", topLeft.x);
  background.setAttribute("y", topLeft.y);
  background.setAttribute("width", bottomRight.x - topLeft.x);
  background.setAttribute("height", bottomRight.y - topLeft.y);
  background.setAttribute("rx", 4);
  svg.prepend(background);
}
