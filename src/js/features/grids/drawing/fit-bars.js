/** Taille des accords : aussi grands que leur case le permet, sans dépasser. */
import { updateCssVariables } from "../../../shared/dom.js";
import { createChordLabel } from "./chord-label.js";
import { render } from "../templates.js";

const SMALLEST = 0.3;
const LARGEST = 1.9;
const REFERENCE = 0.5;
const STEPS = 9;
const MARGIN = 0.98;
const SAMPLE_CHORDS = ["D6", "Bm7"];
/** Largeur de la mesure témoin par rapport à une mesure ordinaire. */
const SAMPLE_WIDTH = 1.1;
const MAX_CACHED = 400;

const largestSizes = new Map();
const fittedKeys = new WeakMap();

const getFontSize = (element) => getComputedStyle(element).fontSize;

export function fitBars(root) {
  for (const bar of root.querySelectorAll(".grid-bar")) {
    const chords = [...bar.querySelectorAll(".bar-chord")];
    if (!chords.length || !bar.clientWidth) continue;
    const key = `${bar.clientWidth}|${bar.textContent}|${getFontSize(bar)}`;
    if (fittedKeys.get(bar) === key) continue;
    setSize(chords, findFittingSize(chords, Math.min(LARGEST, getLargestSize(bar) / MARGIN)));
    fittedKeys.set(bar, key);
  }
}

const setSize = (chords, size) => {
  for (const chord of chords) updateCssVariables(chord, { "--chord-size": `${size.toFixed(3)}em` });
};

function findFittingSize(chords, largest) {
  setSize(chords, REFERENCE);
  const height = Math.max(...chords.map((chord) => chord.clientHeight));
  const fits = (size) => {
    setSize(chords, size);
    return chords.every(
      (chord) => chord.scrollWidth <= chord.clientWidth + 1 && chord.scrollHeight <= height + 1,
    );
  };
  if (fits(largest)) return largest * MARGIN;
  let [low, high] = [SMALLEST, largest];
  for (let step = 0; step < STEPS; step++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low * MARGIN;
}

/**
 * Taille qu'auraient « D6 » et « Bm7 » dans une mesure à deux accords : un accord seul ne doit pas
 * devenir énorme.
 */
export function getLargestSize(bar) {
  const width = getUsualWidth(bar);
  const height = bar.clientHeight;
  const fontSize = getFontSize(bar);
  const key = `${width}|${height}|${fontSize}`;
  if (!largestSizes.has(key)) {
    if (largestSizes.size > MAX_CACHED) largestSizes.clear();
    largestSizes.set(key, measureSample({ width, height, fontSize }));
  }
  return largestSizes.get(key);
}

/** Largeur d'une mesure de cette ligne, si toutes étaient égales. */
function getUsualWidth(bar) {
  const bars = [...bar.parentElement.children].filter((cell) => cell.matches(".grid-bar"));
  let width = 0;
  let shares = 0;
  for (const cell of bars) {
    width += cell.offsetWidth;
    shares += parseFloat(getComputedStyle(cell).flexGrow) || 1;
  }
  return Math.round((width / shares) * SAMPLE_WIDTH);
}

function measureSample({ width, height, fontSize }) {
  const { sample, first, second } = render("sample-bar").refs;
  updateCssVariables(sample, {
    "--text-size": fontSize,
    "--width": `${width}px`,
    "--height": `${height}px`,
  });
  first.append(createChordLabel(SAMPLE_CHORDS[0]));
  second.append(createChordLabel(SAMPLE_CHORDS[1]));
  document.body.append(sample);
  const size = findFittingSize([first, second], LARGEST);
  sample.remove();
  return size;
}
