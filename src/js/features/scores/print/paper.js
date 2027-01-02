/** Partition telle qu'elle sera imprimée. */
import { createPrintedGrid, drawAbc, fitGrids } from "../../../bridges/scores.js";
import {
  createDiagramList,
  drawDiagramsOnScore,
  getChosenPositions,
  ON_SCORE,
  ON_TOP,
} from "../score-diagrams.js";
import { setBarsPerLine } from "../../../shared/abc/bars-per-line.js";

/** Espace entre les portées, en points. */
const STAFF_SPACES = { s: 28, n: 45, a: 75 };
const GRID_TEXT_SIZE = 20;
const PORTRAIT_WIDTH = 700;
const LANDSCAPE_WIDTH = 1000;
const ALL_BARS = "auto";
const DETAILS = /^[RCOZSN]:.*\n?/gm;
const COMPOSER = /^C:.*\n?/gm;
const CHORDS = /"[^"]*"/g;

export const isLandscape = ({ or: orientation }) => orientation === "l";
export const getPaperWidth = (options) => (isLandscape(options) ? LANDSCAPE_WIDTH : PORTRAIT_WIDTH);

/** Partition avec ou sans ses détails et ses accords. `composer` : celui de la fiche du morceau. */
export function preparePrintedAbc(abc, composer, { hd: hasDetails, ch: hasChords, sp: space }) {
  let text = abc;
  if (!hasDetails) text = text.replace(DETAILS, "");
  else if (composer) {
    const withoutComposer = text.replace(COMPOSER, "");
    text = withoutComposer.replace(/^(T:.*)$/m, (title) => `${title}\nC:${composer}`);
  }
  if (!hasChords) text = text.replace(CHORDS, "");
  const spacing = `%%staffsep ${STAFF_SPACES[space] || STAFF_SPACES.n}`;
  if (!/^X:.*$/m.test(text)) return `${spacing}\n${text}`;
  return text.replace(/^X:.*$/m, (number) => `${number}\n${spacing}`);
}

/** Dessine la partition, puis en dessous la grille d'accords et l'ABC s'ils sont demandés. */
export function createScorePaper(tune, abc, options) {
  const score = document.createElement("div");
  const nodes = [score];
  const grid = options.gr ? createPrintedGrid(tune, GRID_TEXT_SIZE) : null;
  if (grid) nodes.push(grid);
  if (options.abc) nodes.push(createAbcText(abc));
  const { mp: barsPerLine } = options;
  // Une chanson place elle-même ses paroles sous chaque ligne.
  const isArranged = tune.arrange && barsPerLine !== ALL_BARS;
  const source = isArranged ? tune.arrange(barsPerLine) : abc;
  const drawingOptions = isArranged ? { ...options, mp: ALL_BARS } : options;
  const draw = () => {
    drawScore(score, preparePrintedAbc(source, tune.comp, options), drawingOptions);
    const positions = getChosenPositions(tune);
    if (options.dg === ON_SCORE) drawDiagramsOnScore(score, positions);
    if (options.dg === ON_TOP) placeUnderTitle(score, createDiagramList(source, positions));
    if (grid) fitGrids(grid.parentElement);
  };
  return { nodes, draw };
}

/** Une ligne par élément : un long texte passe d'une feuille à l'autre. */
function createAbcText(abc) {
  const text = document.createElement("div");
  text.className = "printed-abc";
  for (const line of abc.trim().split("\n")) {
    const element = document.createElement("div");
    element.textContent = line;
    text.append(element);
  }
  return text;
}

/** Avant la première portée. */
function placeUnderTitle(score, diagrams) {
  if (!diagrams.length) return;
  const row = document.createElement("div");
  row.className = "printed-diagrams";
  row.append(...diagrams);
  const lines = [...score.children];
  const firstStaff = lines.find((line) => line.querySelector(".abcjs-staff"));
  score.insertBefore(row, firstStaff || lines[0]);
}

function drawScore(element, abc, options) {
  const { sz: size, mp: barsPerLine } = options;
  const drawingOptions = {
    barNumbers: Boolean(options.nb),
    responsive: "resize",
    add_classes: true,
    staffwidth: Math.round(getPaperWidth(options) / size),
    oneSvgPerLine: true,
    paddingtop: 4,
    paddingbottom: 4,
    paddingleft: 0,
    paddingright: 0,
  };
  const wanted = barsPerLine === ALL_BARS ? abc : setBarsPerLine(abc, barsPerLine);
  // Écriture trop particulière pour être recoupée : abcjs s'en approche.
  if (!wanted) {
    const wrap = { minSpacing: 1.5, maxSpacing: 3.2, preferredMeasuresPerLine: barsPerLine };
    drawingOptions.wrap = wrap;
  }
  try {
    drawAbc(element, wanted || abc, drawingOptions);
  } catch (error) {
    console.warn("Partition illisible", error);
    element.textContent = "Impossible d’afficher la partition.";
  }
}
