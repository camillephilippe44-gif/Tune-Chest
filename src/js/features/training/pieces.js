/**
 * Morceaux affichés dans « S'entraîner » : un seul, ou ceux d'une suite. Un morceau : `{ tune,
 * abc, lastAbc, speed, onSpeed }`. `abc` : ce qui est joué ; `lastAbc` : la dernière fois, avec la
 * fin prévue dans la suite ; `score` et `lastScore` : ces deux partitions telles qu'on les
 * affiche, absentes pour un morceau seul ; `turns`, `figure`, `figureName`, `heading` : pour un
 * set de céilí, ses tours (program.js) et sa figure, `heading` étant montré avant son premier
 * morceau ; `speed` : vitesse voulue pour lui seul, en pour cent.
 */
import {
  addButtonNumbers,
  getDisplayedAbc,
  getTablatureOptions,
  listMeasuredParts,
  renderPlayableScore,
} from "../../bridges/training.js";
import { displayTitle } from "../../bridges/common.js";
import { arrangeBars } from "../../shared/abc/bars-per-line.js";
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
const PADDING = 4;
const IN_PASSAGE = "is-in-passage";
const OUTSIDE = "is-outside-passage";

/**
 * Dessine un morceau. Rend `{ block, paper, visual, moments, length, parts, showEnding }` ;
 * `showEnding` reçoit `true` pour la fin prévue dans la suite, `false` pour celle du morceau.
 */
export function drawPiece(container, { tune, score, lastScore, heading }, position) {
  const { block, title, key, paper } = render("training-piece").refs;
  title.textContent = (position ? `${position}. ` : "") + displayTitle(tune.title);
  key.textContent = getKeyLabel(tune);
  if (heading) container.append(heading);
  container.append(block);
  const drawn = { block, paper, visual: null, moments: [], length: 0, parts: [] };
  const draw = (abc) => {
    const shown = abc === undefined ? tune : { ...tune, abc, alts: undefined };
    Object.assign(drawn, drawPaper(container, paper, shown));
  };
  let isEndingShown = false;
  drawn.showEnding = (isShown) => {
    if (score === lastScore || isShown === isEndingShown) return;
    isEndingShown = isShown;
    draw(isShown ? lastScore : score);
  };
  draw(score);
  return drawn;
}

function drawPaper(container, paper, tune) {
  try {
    const barsPerLine = container.clientWidth < NARROW ? NARROW_BARS_PER_LINE : BARS_PER_LINE;
    const music = addButtonNumbers(getDisplayedAbc(tune)).replace(HEADINGS, "");
    const abc = arrangeBars(music, barsPerLine);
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
    return { visual, moments, length, parts };
  } catch (error) {
    console.warn("Partition illisible", error);
    paper.textContent = "Impossible d’afficher la partition.";
    return { visual: null, moments: [], length: 0, parts: [] };
  }
}

const getStaffWidth = (width) =>
  Math.max(STAFF.min, Math.min(STAFF.max, Math.round(width * STAFF.ratio)));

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
