/** Dessine la partition en plein écran, selon les réglages. */
import { displayTitle } from "../../../bridges/common.js";
import {
  addButtonNumbers,
  drawAbc,
  getShownAbc,
  getTablatureOptions,
} from "../../../bridges/scores.js";
import { setBarsPerLine } from "../../../shared/abc/bars-per-line.js";

const LINE_SPACES = { s: 28, n: 45, a: 75 };
const MIN_WIDTH = 300;
const MAX_WIDTH = 900;
const SIDE_MARGIN = 40;
/** Une ligne trop longue déborde de la largeur demandée : on redessine plus large, donc plus petit. */
const MAX_WIDENINGS = 3;
const OVERFLOW = 1.02;
const VISIBLE_REDUCTION = 1.08;
const MAX_TRIES = 9;
const WIDENING = 1.17;

/** Texte à dessiner : titre, compositeur, accords et espace entre les lignes. */
export function prepareAbc(tune, settings) {
  const shown = getShownAbc(tune, { hasChords: settings.ch });
  const abc = changeHeading(addButtonNumbers(shown.replace(/\r/g, "")), tune, settings.hd);
  const spacing = `%%staffsep ${LINE_SPACES[settings.sp] || LINE_SPACES.n}`;
  const number = /^X:.*$/m;
  if (!number.test(abc)) return `${spacing}\n${abc}`;
  return abc.replace(number, (line) => `${line}\n${spacing}`);
}
function changeHeading(abc, { title, comp: composer }, isShown) {
  if (!isShown) return abc.replace(/^[TRCOZSNH]:.*\n?/gm, "");
  const titled = abc.replace(/^T:.*$/m, () => `T:${displayTitle(title)}`);
  if (!composer) return titled;
  return titled.replace(/^C:.*\n?/gm, "").replace(/^(T:.*)$/m, (line) => `${line}\nC:${composer}`);
}

/** Rend `{ visual, isReduced }` ; `isReduced` : les notes sont plus petites que demandé. */
export function drawFullScore(paper, abc, settings, availableWidth) {
  const width =
    Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, availableWidth - SIDE_MARGIN)) / settings.sz;
  if (settings.mp === "auto") {
    return { ...drawLines(paper, abc, width), isReduced: false };
  }
  const barsPerLine = Number(settings.mp);
  const arranged = setBarsPerLine(abc, barsPerLine);
  if (!arranged) return drawWrapped(paper, abc, width, barsPerLine);
  const { visual, finalWidth } = drawLines(paper, arranged, width);
  return { visual, isReduced: finalWidth > width * VISIBLE_REDUCTION };
}

function draw(paper, abc, width, options = {}) {
  paper.replaceChildren();
  return drawAbc(paper, abc, {
    responsive: "resize",
    add_classes: true,
    oneSvgPerLine: true,
    ...getTablatureOptions(),
    staffwidth: Math.round(width),
    paddingtop: 4,
    paddingbottom: 4,
    paddingleft: 0,
    paddingright: 0,
    ...options,
  });
}

/** Garde les lignes du texte. */
function drawLines(paper, abc, width) {
  let finalWidth = width;
  let visual = draw(paper, abc, finalWidth);
  for (let count = 0; count < MAX_WIDENINGS; count++) {
    const drawnWidth = paper.querySelector("svg")?.viewBox.baseVal?.width;
    if (!drawnWidth || drawnWidth <= finalWidth * OVERFLOW) break;
    finalWidth = drawnWidth;
    visual = draw(paper, abc, finalWidth);
  }
  return { visual, finalWidth };
}

/** Laisse abcjs couper les lignes, en élargissant jusqu'à avoir assez de mesures sur une ligne. */
function drawWrapped(paper, abc, width, barsPerLine) {
  const wrap = { minSpacing: 1.3, maxSpacing: 3.2, preferredMeasuresPerLine: barsPerLine };
  let visual = null;
  for (let count = 0; count < MAX_TRIES; count++) {
    visual = draw(paper, abc, width * WIDENING ** count, { wrap });
    const { longest, total } = countBars(visual);
    if (longest >= Math.min(barsPerLine, total)) return { visual, isReduced: count > 0 };
  }
  return { visual, isReduced: true };
}
function countBars({ lines = [] }) {
  const counts = lines
    .filter(({ staff }) => staff)
    .map(({ staff }) => {
      const [voice = []] = staff[0].voices || [];
      return voice.filter((element, index) => index && element.el_type === "bar").length;
    });
  return {
    longest: Math.max(0, ...counts),
    total: counts.reduce((sum, count) => sum + count, 0),
  };
}
