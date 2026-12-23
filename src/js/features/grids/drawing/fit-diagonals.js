/**
 * Mesures en diagonale : chaque accord prend la plus grande taille possible dans son morceau, là où
 * il a le plus de place, sans toucher une diagonale. Coordonnées de -1 à 1, le haut vers -1.
 */
import { updateCssVariables } from "../../../shared/dom.js";
import { getLargestSize } from "./fit-bars.js";

const SMALLEST_SIZE = 5;
const STEPS = 10;
/** Places essayées sur la largeur et la hauteur de la mesure. */
const TRIES = 12;
const SIDE_MARGIN = 6;
const TOP_MARGIN = 4;

const fittedKeys = new WeakMap();

export function fitDiagonals(root) {
  for (const bar of root.querySelectorAll(".bar-grid.is-diagonal .grid-bar")) {
    const size = { width: bar.clientWidth, height: bar.clientHeight };
    if (!size.width || !size.height) continue;
    const key = `${size.width}x${size.height}|${bar.textContent}`;
    if (fittedKeys.get(bar) === key) continue;
    fittedKeys.set(bar, key);
    const lines = readLines(bar);
    const largest = Math.min(
      size.height,
      getLargestSize(bar) * parseFloat(getComputedStyle(bar).fontSize),
    );
    for (const chord of bar.querySelectorAll(".diagonal-chord")) {
      fitChord(chord, { ...size, lines, largest: Math.max(SMALLEST_SIZE + 1, largest) });
    }
  }
}

function readLines(bar) {
  return [...bar.querySelectorAll(".bar-diagonals line")].map((line) => {
    const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((name) =>
      Number(line.getAttribute(name)),
    );
    return [
      { x: x1, y: y1 },
      { x: x2, y: y2 },
    ];
  });
}

function fitChord(chord, { width, height, lines, largest }) {
  const [left, bottom, right, top] = chord.dataset.area.split(",").map(Number);
  const center = { x: (left + right) / 2, y: -(bottom + top) / 2 };
  /** Meilleure place à cette taille, ou `null` si l'accord ne rentre pas. */
  const findPlace = (size) => {
    updateCssVariables(chord, { "--chord-size": `${size}px` });
    const halfWidth = (chord.offsetWidth + SIDE_MARGIN) / width;
    const halfHeight = (chord.offsetHeight + TOP_MARGIN) / height;
    return findNearestPlace(center, { halfWidth, halfHeight, lines });
  };

  let size = SMALLEST_SIZE;
  let place = findPlace(size) || center;
  const largestPlace = findPlace(largest);
  if (largestPlace) {
    size = largest;
    place = largestPlace;
  } else {
    let tooLarge = largest;
    for (let step = 0; step < STEPS; step++) {
      const middle = (size + tooLarge) / 2;
      const found = findPlace(middle);
      if (found) {
        size = middle;
        place = found;
      } else tooLarge = middle;
    }
  }
  updateCssVariables(chord, {
    "--chord-size": `${Math.floor(size * 2) / 2}px`,
    "--left": `${(place.x + 1) * 50}%`,
    "--top": `${(place.y + 1) * 50}%`,
  });
}

/** Place la plus proche du centre de la zone où le texte ne touche aucune ligne. */
function findNearestPlace(center, { halfWidth, halfHeight, lines }) {
  if (halfWidth > 1 || halfHeight > 1) return null;
  let nearest = null;
  let shortest = Infinity;
  for (let column = 0; column <= TRIES; column++) {
    for (let row = 0; row <= TRIES; row++) {
      const point = {
        x: -1 + halfWidth + ((2 - 2 * halfWidth) * column) / TRIES,
        y: -1 + halfHeight + ((2 - 2 * halfHeight) * row) / TRIES,
      };
      const distance = Math.hypot(point.x - center.x, point.y - center.y);
      if (distance >= shortest || isCut(point, center, lines)) continue;
      if (touchesLine(point, halfWidth, halfHeight, lines)) continue;
      shortest = distance;
      nearest = point;
    }
  }
  return nearest;
}

const isCut = (from, to, lines) => lines.some(([start, end]) => areCrossing(from, to, start, end));

function touchesLine({ x, y }, halfWidth, halfHeight, lines) {
  const corners = [
    { x: x - halfWidth, y: y - halfHeight },
    { x: x + halfWidth, y: y - halfHeight },
    { x: x + halfWidth, y: y + halfHeight },
    { x: x - halfWidth, y: y + halfHeight },
  ];
  const isInside = (point) =>
    Math.abs(point.x - x) < halfWidth && Math.abs(point.y - y) < halfHeight;
  return (
    corners.some((corner, index) => isCut(corner, corners[(index + 1) % 4], lines)) ||
    lines.some((line) => line.some(isInside))
  );
}

/** De quel côté de la ligne `from` → `to` se trouve le point : -1, 0 ou 1. */
const getSide = (from, to, point) =>
  Math.sign((to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x));

const areCrossing = (a, b, c, d) =>
  getSide(a, b, c) !== getSide(a, b, d) && getSide(c, d, a) !== getSide(c, d, b);
