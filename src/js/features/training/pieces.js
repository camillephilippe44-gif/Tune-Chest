/**
 * Morceaux affichés dans « S'entraîner » : un seul, ou ceux d'une suite. Un morceau :
 * `{ tune, abc, lastAbc, speed, onSpeed }`. `abc` : ce qui est joué ; `lastAbc` : la dernière fois,
 * avec la fin prévue dans la suite ; `speed` : vitesse voulue pour lui seul, en pour cent.
 */
import {
  addButtonNumbers,
  getDisplayedAbc,
  getTablatureOptions,
  listMeasuredParts,
  renderPlayableScore,
} from "../../bridges/training.js";
import { displayTitle } from "../../bridges/common.js";
import { setBarsPerLine } from "../../shared/abc/bars-per-line.js";
import { getHeadEnd } from "../../shared/abc/measures.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { getWholeDuration, listShapes } from "../../shared/score-view/abcjs-timing.js";
import { listMoments, listPartPassages } from "./program.js";
import { render } from "./templates.js";

const HEADINGS = /^(T|R|C|Z|S|N|H|O|B):.*\n/gm;
/** Largeur de dessin : plus étroite sur un téléphone, pour des notes plus grosses. */
const STAFF = { min: 480, max: 800, ratio: 1.3 };
const NARROW = 560;
const BARS_PER_LINE = 4;
const NARROW_BARS_PER_LINE = 2;
const BEFORE_PART = /^(?=P:)/m;
const PADDING = 4;
const IN_PASSAGE = "is-in-passage";
const OUTSIDE = "is-outside-passage";

/** Dessine un morceau. Rend `{ block, paper, visual, moments, length, parts }`. */
export function drawPiece(container, { tune }, position) {
  const { block, title, key, paper } = render("training-piece").refs;
  title.textContent = (position ? `${position}. ` : "") + displayTitle(tune.title);
  key.textContent = getKeyLabel(tune);
  container.append(block);
  const drawn = { block, paper, visual: null, moments: [], length: 0, parts: [] };
  try {
    const abc = arrangeLines(
      addButtonNumbers(getDisplayedAbc(tune)).replace(HEADINGS, ""),
      container.clientWidth,
    );
    const visual = renderPlayableScore(paper, abc, {
      ...getTablatureOptions(),
      staffwidth: getStaffWidth(container.clientWidth),
      selectTypes: false,
      paddingtop: PADDING,
      paddingbottom: PADDING,
      paddingleft: PADDING,
      paddingright: PADDING,
    });
    const wholeDuration = getWholeDuration(visual);
    const moments = listMoments(visual.noteTimings, wholeDuration);
    const length = visual.noteTimings[visual.noteTimings.length - 1].milliseconds / wholeDuration;
    const parts = listPartPassages(listMeasuredParts(abc), moments, length);
    Object.assign(drawn, { visual, moments, length, parts });
  } catch (error) {
    console.warn("Partition illisible", error);
    paper.textContent = "Impossible d’afficher la partition.";
  }
  return drawn;
}

const getStaffWidth = (width) =>
  Math.max(STAFF.min, Math.min(STAFF.max, Math.round(width * STAFF.ratio)));

/** Mesures réparties en lignes ; les parties écrites (`P:`) gardent leur nom. */
function arrangeLines(abc, width) {
  const barsPerLine = width < NARROW ? NARROW_BARS_PER_LINE : BARS_PER_LINE;
  const headEnd = getHeadEnd(abc);
  const head = abc.slice(0, headEnd);
  const parts = abc.slice(headEnd).split(BEFORE_PART);
  const arranged = parts.map((part) => {
    const [name] = /^P:.*\n/.exec(part) || [""];
    const score = setBarsPerLine(head + part.slice(name.length), barsPerLine);
    return score ? name + score.slice(headEnd) : part;
  });
  return head + arranged.join("");
}

/** Met en couleur les notes du passage ; `passage` : `null` pour tout remettre en noir. */
export function showPassage({ visual }, passage) {
  if (!visual) return;
  const wholeDuration = getWholeDuration(visual);
  const inside = new Set();
  const outside = new Set();
  for (const timing of visual.noteTimings) {
    const time = timing.milliseconds / wholeDuration;
    const isInside = passage && time >= passage.start - 1e-6 && time < passage.end - 1e-6;
    for (const shape of listShapes(timing)) (isInside ? inside : outside).add(shape);
  }
  for (const shape of outside) {
    shape.classList?.remove(IN_PASSAGE);
    shape.classList?.toggle(OUTSIDE, Boolean(passage) && !inside.has(shape));
  }
  for (const shape of inside) {
    shape.classList?.add(IN_PASSAGE);
    shape.classList?.remove(OUTSIDE);
  }
}
