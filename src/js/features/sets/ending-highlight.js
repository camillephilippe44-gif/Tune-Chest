/**
 * Surligne en bleu, sur l'aperçu dessiné, la fin du morceau, après une double barre orange ; en vert
 * si la personne a choisi de garder la dernière mesure telle quelle.
 */

const SVG = "http://www.w3.org/2000/svg";
const NOTES = '[class*="abcjs-n"],[class*="abcjs-rest"],[class*="abcjs-bar"],[class*="abcjs-beam"]';
const BAR = '[class*="abcjs-bar"]';

const isVisible = ({ width, height }) => width > 0 || height > 0;
const listBoxes = (elements) =>
  elements.map((element) => element.getBoundingClientRect()).filter(isVisible);

function getLine(element, missing) {
  const match = /abcjs-l(\d+)/.exec(element.getAttribute("class") || "");
  return match ? Number(match[1]) : missing;
}

/** Les `barCount` dernières mesures : tout ce qui suit la barre d'avant, ligne par ligne. */
export function highlightEnding(element, barCount, isKept = false) {
  const svg = element.querySelector("svg");
  if (!barCount || !svg?.getScreenCTM()) return;
  const bars = [...svg.querySelectorAll(BAR)].filter((bar) => !bar.parentNode.closest(BAR));
  const start = bars[bars.length - 1 - barCount];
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
    const left = startsAtBar ? startBox.right : undefined;
    const background = drawBackground(svg, highlighted, listBoxes(onLine), left);
    background.classList.toggle("is-kept", isKept);
  }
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
  return background;
}
