/** Mesure coupée en diagonales, « à la française » : un accord par morceau. */
import { setCssVariables } from "../../../shared/dom.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getLines, splitDiagonally } from "../model/diagonals.js";
import { COUNTERCLOCKWISE, settings } from "../settings.js";
import { render } from "../templates.js";
import { createChordLabel } from "./chord-label.js";

const SVG = "http://www.w3.org/2000/svg";
/** Taille de départ des accords selon leur nombre ; fit-diagonals.js l'ajuste ensuite. */
const SIZES = { 1: 1, 2: 0.86 };
const SMALL_SIZE = 0.72;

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

/** Petit dessin d'un découpage, pour les boutons, dans le sens de lecture choisi. */
export function createSplitIcon(shape) {
  const icon = createShape("svg", { viewBox: "-1.05 -1.05 2.1 2.1", "aria-hidden": "true" });
  icon.append(
    createShape("rect", { x: -1, y: -1, width: 2, height: 2 }),
    ...getLines(shape, isCounterclockwise()).map(([x1, y1, x2, y2]) =>
      createShape("line", { x1, y1: -y1, x2, y2: -y2 }),
    ),
  );
  return icon;
}
