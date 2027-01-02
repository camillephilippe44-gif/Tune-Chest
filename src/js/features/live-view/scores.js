/** Partitions du Live, à la taille du texte : dessinées quand leur page approche. */
import { drawSheetScores, renderPlayableScore } from "../../bridges/live-view.js";
import { arrangeBars } from "../../shared/abc/bars-per-line.js";
import { updateCssVariables } from "../../shared/dom.js";
import { planScore } from "./score-plan.js";

const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
/** Taille du texte pour laquelle une portée est à sa taille d'origine. */
const USUAL_SIZE = 22;
const PADDING = 4;
const RESERVED = "is-reserved";
/** Mesures d'un début de partition : toutes sur une ligne, jamais étirées sur une portée de huit. */
const OPENING_BARS = 4;

const waiting = new WeakMap();
const excerpts = new WeakSet();
const openings = new WeakSet();
/** Hauteur de chaque partition, selon ses mesures par ligne : elle ne dépend pas de sa largeur. */
const heights = new WeakMap();

/** `isExcerpt` : sans numéros de mesure ; `isOpening` : seulement les premières mesures. */
export function createScore(abc, { isExcerpt = false, isOpening = false } = {}) {
  const holder = document.createElement("div");
  holder.className = "live-score";
  waiting.set(holder, abc);
  if (isExcerpt || isOpening) excerpts.add(holder);
  if (isOpening) openings.add(holder);
  heights.set(holder, new Map());
  return holder;
}

const listScores = (page) =>
  [...page.querySelectorAll(".live-score")].filter((holder) => waiting.get(holder));

const planHolder = (holder, textSize) =>
  planScore(
    holder.parentElement.clientWidth,
    textSize,
    openings.has(holder) ? OPENING_BARS : Infinity,
  );

export function drawScores(page, textSize = USUAL_SIZE) {
  drawSheetScores(page);
  for (const holder of listScores(page)) {
    const plan = planHolder(holder, textSize);
    holder.classList.remove(RESERVED);
    updateCssVariables(holder, { "--score-width": `${plan.width}px`, "--score-height": "" });
    drawScore(holder, plan);
  }
}

/** Garde la place des partitions à cette taille, sans les dessiner : pour essayer vite. */
export function reserveScores(page, textSize) {
  for (const holder of listScores(page)) {
    const plan = planHolder(holder, textSize);
    const height = (measureHeight(holder, plan) * plan.width) / plan.staffwidth;
    holder.replaceChildren();
    holder.classList.add(RESERVED);
    updateCssVariables(holder, {
      "--score-width": `${plan.width}px`,
      "--score-height": `${height}px`,
    });
  }
}

function measureHeight(holder, plan) {
  const known = heights.get(holder);
  if (!known.has(plan.barsPerLine)) {
    drawScore(holder, plan);
    const { width, height } = holder.querySelector("svg")?.viewBox.baseVal || {};
    known.set(plan.barsPerLine, width ? (height * plan.staffwidth) / width : 0);
  }
  return known.get(plan.barsPerLine);
}

function drawScore(holder, { staffwidth, barsPerLine }) {
  const abc = arrangeBars(waiting.get(holder), barsPerLine).replace(HEADINGS, "");
  // Le dessin fixe lui-même la taille de son élément : il a le sien.
  const drawing = document.createElement("div");
  // Toujours la portée, sans bouton « ABC ».
  drawing.dataset.abcv = "sc";
  holder.replaceChildren(drawing);
  try {
    renderPlayableScore(drawing, abc, {
      ...(excerpts.has(holder) ? { barNumbers: false } : {}),
      staffwidth,
      paddingtop: PADDING,
      paddingbottom: PADDING,
      paddingleft: PADDING,
      paddingright: PADDING,
    });
  } catch (error) {
    console.warn("Partition illisible", error);
    holder.textContent = "Impossible d’afficher la partition.";
  }
}
