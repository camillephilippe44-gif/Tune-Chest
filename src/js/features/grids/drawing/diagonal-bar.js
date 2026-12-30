/** Mesure coupée en diagonales, « à la française » : un accord par morceau. */
import { setCssVariables } from "../../../shared/dom.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getBeats, listStarts } from "../../../shared/music/drawn-splits.js";
import { getLines, splitDiagonally } from "../model/diagonals.js";
import { COUNTERCLOCKWISE, settings } from "../settings.js";
import { render } from "../templates.js";
import { createChordLabel } from "./chord-label.js";

const SVG = "http://www.w3.org/2000/svg";
/** Taille de départ des accords selon leur nombre ; fit-diagonals.js l'ajuste ensuite. */
const SIZES = { 1: 1, 2: 0.86 };
const SMALL_SIZE = 0.72;
/** Demi-largeur du petit dessin classique, pour une demi-hauteur de 1. */
const UPRIGHT_ICON_REACH = 1.35;

export const isCounterclockwise = () => settings.direction === COUNTERCLOCKWISE;

export const splitBar = (bar, meter) => splitDiagonally(bar, meter, isCounterclockwise());

/** `capo` : l'accord est écrit tel qu'on le joue avec ce capo. */
export function createDiagonalBar(bar, { meter, capo = 0, isHeld = false, spelling }) {
  const content = document.createDocumentFragment();
  const split = splitBar(bar, meter);
  if (!split) return content;
  const { content: drawing, refs } = render("diagonals");
  refs.diagonals.append(...split.lines.map(createLine));
  const size = SIZES[split.chords.length] || SMALL_SIZE;
  content.append(
    drawing,
    ...split.chords.map((chord, index) => {
      const label = createPlace(split.areas[index], size);
      label.classList.toggle("is-held", isHeld);
      label.append(createChordLabel(transposeChord(chord, -capo, spelling)));
      return label;
    }),
  );
  return content;
}

function createPlace(area, size) {
  const [left, bottom, right, top] = area;
  const place = document.createElement("div");
  place.className = "diagonal-chord";
  place.dataset.area = area.join(",");
  setCssVariables(place, {
    "--left": `${((left + right) / 2 + 1) * 50}%`,
    "--top": `${(1 - (bottom + top) / 2) * 50}%`,
    "--chord-size": `${size}em`,
  });
  return place;
}

/** Dans un dessin SVG, le haut est du côté négatif. */
function createLine([x1, y1, x2, y2]) {
  return createShape("line", {
    x1,
    y1: -y1,
    x2,
    y2: -y2,
    "vector-effect": "non-scaling-stroke",
  });
}

function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

/** Petit dessin d'un découpage, pour les boutons, tel que les mesures sont affichées. */
export const createSplitIcon = (shape) =>
  settings.isDiagonal ? createDiagonalIcon(shape) : createUprightIcon(shape);

/** Affichage classique : des traits verticaux, dans une case plus large que haute. */
function createUprightIcon(shape) {
  const icon = createShape("svg", { viewBox: "-1.4 -1.05 2.8 2.1", "aria-hidden": "true" });
  const [, ...starts] = listStarts(getBeats(shape));
  const places = starts.map((start) => (start * 2 - 1) * UPRIGHT_ICON_REACH);
  icon.append(
    createShape("rect", {
      x: -UPRIGHT_ICON_REACH,
      y: -1,
      width: 2 * UPRIGHT_ICON_REACH,
      height: 2,
    }),
    ...places.map((x) => createShape("line", { x1: x, y1: -1, x2: x, y2: 1 })),
  );
  return icon;
}

function createDiagonalIcon(shape) {
  const icon = createShape("svg", { viewBox: "-1.05 -1.05 2.1 2.1", "aria-hidden": "true" });
  icon.append(
    createShape("rect", { x: -1, y: -1, width: 2, height: 2 }),
    ...getLines(shape, isCounterclockwise()).map(([x1, y1, x2, y2]) =>
      createShape("line", { x1, y1: -y1, x2, y2: -y2 }),
    ),
  );
  return icon;
}
