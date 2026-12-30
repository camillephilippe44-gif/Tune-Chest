/**
 * Diagrammes d'accords d'une partition : en haut, ou au-dessus de chaque accord. Pour la fiche du
 * morceau, le plein écran et l'impression.
 */
import {
  createDiagram,
  createSmallDiagram,
  findPosition,
  getInstrument,
} from "../../bridges/diagrams.js";
import { extractChords, isChordName } from "../../shared/music/written-chords.js";

/** Où les montrer. */
export const NONE = "n";
export const ON_TOP = "t";
export const ON_SCORE = "s";

const CHORDS = "text.abcjs-chord";
/** Taille d'un diagramme sur la portée : elle suit la place entre l'accord et ses voisins. */
const LARGEST = 0.75;
const SMALLEST = 0.42;
const TEXT_HEIGHT = 15;
const GAP = 2;

/** Positions choisies dans la grille du morceau ; elles servent aussi sur la partition. */
export const getChosenPositions = ({ grid }) => ({ dv: grid?.dv });

const cleanName = (text) =>
  text.replace(/"/g, "").split("\n")[0].replace(/♭/g, "b").replace(/♯/g, "#").trim();

/** Tous les accords écrits, une fois chacun. `sheet` : positions choisies, `{ dv }`. */
export function createDiagramList(abc, sheet) {
  const names = extractChords(abc)
    .removed.map(({ text }) => cleanName(text))
    .filter(isChordName);
  return [...new Set(names)]
    .map((name) => createDiagram({ n: name, f: findPosition(sheet, name), t: getInstrument() }))
    .filter(Boolean);
}

/** Agrandit chaque ligne vers le haut pour y poser les diagrammes. */
export function drawDiagramsOnScore(paper, sheet) {
  for (const line of paper.querySelectorAll("svg")) addDiagrams(line, sheet);
}

function addDiagrams(line, sheet) {
  const places = listPlaces(line, sheet);
  if (!places.length) return;
  const bottom = Math.min(...places.map(({ y }) => y)) - TEXT_HEIGHT;
  let top = bottom;
  places.forEach(({ x, diagram }, index) => {
    const [, , fullWidth, fullHeight] = readBox(diagram);
    const gaps = [places[index - 1], places[index + 1]]
      .filter(Boolean)
      .map((neighbour) => Math.abs(neighbour.x - x) - GAP);
    const scale = Math.max(SMALLEST, Math.min(LARGEST, ...gaps.map((gap) => gap / fullWidth)));
    const width = fullWidth * scale;
    const height = fullHeight * scale;
    const box = { x: x - width / 2, y: bottom - height, width, height, stroke: "none" };
    for (const [name, value] of Object.entries(box)) diagram.setAttribute(name, value);
    line.append(diagram);
    top = Math.min(top, bottom - height);
  });
  const [left, oldTop, lineWidth, lineHeight] = readBox(line);
  const added = Math.max(0, oldTop - top + GAP);
  line.setAttribute("viewBox", [left, oldTop - added, lineWidth, lineHeight + added].join(" "));
}

const readBox = (svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number);

/** Un accord répété sur la même ligne n'est dessiné qu'une fois. */
function listPlaces(line, sheet) {
  const chords = [...line.querySelectorAll(CHORDS)]
    .map((text) => ({
      name: cleanName(text.textContent),
      x: Number(text.getAttribute("x")),
      y: Number(text.getAttribute("y")),
    }))
    .sort((a, b) => a.x - b.x);
  return chords
    .filter(({ name }, index) => isChordName(name) && name !== chords[index - 1]?.name)
    .map((chord) => ({ ...chord, diagram: createSmallDiagram(sheet, chord.name) }))
    .filter(({ diagram }) => diagram);
}
