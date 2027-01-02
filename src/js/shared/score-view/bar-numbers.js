/** Petits numéros des mesures, sous le début de chacune. */
import { createLengthReader, getMeter } from "../music/score-bars.js";
import { numberBars } from "../music/bar-numbers.js";
import { readSettingText, writeSettingText } from "../storage.js";

const KEY = "tc_barnb";
const PLAIN_BAR = "bar_thin";
const SVG = "http://www.w3.org/2000/svg";
const LAYER = "bar-numbers";
const TEXT_SIZE = 11;
/** Sous la portée, plus bas que la boucle de la clé de sol. */
const DEPTH = 21;
/** Ce qu'il faut de place sous la dernière portée. */
export const BAR_NUMBERS_HEIGHT = 26;

/** Réglage de l'appareil, pour toutes les partitions affichées. L'éditeur les montre toujours. */
export const areBarNumbersShown = () => readSettingText(KEY) === "1";
export const showBarNumbers = (isShown) => writeSettingText(KEY, isShown ? "1" : "0");

/**
 * Mesures dessinées, première voix : `[{ number, isFirst, line, barLine }]`. `isFirst` : ce numéro
 * n'a pas encore été vu ; `line` : rang de la portée ; `barLine` : barre qui précède sur la ligne.
 */
export function listDrawnBars(visual) {
  const readLength = createLengthReader();
  const bars = [];
  let bar = null;
  let isAfterEdge = false;
  const lines = (visual.lines || []).filter(({ staff }) => staff?.[0]?.voices?.[0]);
  lines.forEach(({ staff }, line) => {
    let barLine = null;
    let isStarted = false;
    for (const element of staff[0].voices[0]) {
      if (element.el_type === "bar") {
        bar = null;
        isAfterEdge ||= element.type !== PLAIN_BAR || Boolean(element.startEnding);
        // Une reprise écrite en tête de ligne n'est pas la fin d'une mesure.
        if (isStarted) barLine = element;
      } else if (element.el_type === "note") {
        isStarted = true;
        if (!bar) bars.push((bar = { line, barLine, isAfterEdge, length: 0 }));
        isAfterEdge = false;
        bar.length += readLength(element);
      }
    }
  });
  const numbers = numberBars(
    bars.map(({ length }) => length),
    getMeter(visual).length,
    (index) => bars[index].isAfterEdge,
  );
  return bars.map(({ line, barLine }, index) => ({
    number: numbers[index],
    isFirst: numbers[index] > 0 && numbers[index] !== numbers[index - 1],
    line,
    barLine,
  }));
}

/** Portées de la première voix, sans les tablatures. */
export const listMainStaves = (element) =>
  [...element.querySelectorAll(".abcjs-staff")].filter(
    ({ classList }) => !classList.contains("abcjs-v1"),
  );

/** Début d'une mesure dans le dessin : sa barre, sinon le bord de la portée. */
export function getBarStart({ barLine }, staff) {
  const shape = barLine?.abselem?.elemset?.[0];
  if (!shape) return staff.getBBox().x;
  const { x, width } = shape.getBBox();
  return x + width / 2;
}

export function drawBarNumbers(element, visual) {
  const staves = listMainStaves(element);
  for (const bar of listDrawnBars(visual)) {
    const staff = staves[bar.line];
    if (!bar.isFirst || !staff) continue;
    const { y, height } = staff.getBBox();
    const text = document.createElementNS(SVG, "text");
    const place = { x: getBarStart(bar, staff), y: y + height + DEPTH };
    for (const [name, value] of Object.entries(place)) text.setAttribute(name, value);
    text.setAttribute("class", bar.barLine ? "bar-number" : "bar-number is-line-start");
    text.setAttribute("font-size", TEXT_SIZE);
    text.textContent = bar.number;
    getLayer(staff.ownerSVGElement).append(text);
  }
}

function getLayer(svg) {
  const known = svg.querySelector(`:scope > .${LAYER}`);
  if (known) return known;
  const layer = document.createElementNS(SVG, "g");
  layer.setAttribute("class", LAYER);
  svg.append(layer);
  // Une ligne de partition dessinée à part s'arrête juste sous ses notes.
  svg.classList.add("has-bar-numbers");
  return layer;
}
