/** Partitions du Live, à la taille du texte : dessinées quand leur page approche. */
import { drawSheetScores, renderPlayableScore } from "../../bridges/live-view.js";
import { arrangeBars } from "../../shared/abc/bars-per-line.js";

const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
/** Taille du texte pour laquelle une portée est à sa taille d'origine. */
const USUAL_SIZE = 22;
const STAFF = { smallest: 300, largest: 1000 };
/** Largeur à partir de laquelle quatre mesures tiennent sur une ligne. */
const WIDE_STAFF = 480;
const PADDING = 4;

const waiting = new WeakMap();

export function createScore(abc) {
  const holder = document.createElement("div");
  holder.className = "live-score";
  // Toujours la portée, sans bouton « ABC ».
  holder.dataset.abcv = "sc";
  waiting.set(holder, abc);
  return holder;
}

export function drawScores(page, textSize = USUAL_SIZE) {
  drawSheetScores(page);
  for (const holder of page.querySelectorAll(".live-score")) {
    const abc = waiting.get(holder);
    if (abc) drawScore(holder, abc, textSize);
  }
}

function drawScore(holder, abc, textSize) {
  const wanted = Math.round((holder.clientWidth * USUAL_SIZE) / textSize);
  const staffwidth = Math.max(STAFF.smallest, Math.min(STAFF.largest, wanted));
  const barsPerLine = staffwidth < WIDE_STAFF ? 2 : 4;
  try {
    renderPlayableScore(holder, arrangeBars(abc, barsPerLine).replace(HEADINGS, ""), {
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
