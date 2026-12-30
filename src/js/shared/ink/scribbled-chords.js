/** Griffonner un accord au stylet l'efface ; le découpage de la mesure reste. */
import { listParts, setChord } from "../music/bar-places.js";

const CHORDS = ".bar-chord, .diagonal-chord";

/**
 * Accords sous un griffonnage : `{ parts, isAimed }`. `points` en pixels ; `isAimed` : le milieu du
 * griffonnage est sur un accord, et non sur un trait de découpage.
 */
export function findScribbledChords(cell, bar, points) {
  const places = [...cell.querySelectorAll(CHORDS)];
  const written = listParts(bar);
  if (places.length !== written.length) return { parts: [], isAimed: false };
  const box = getBox(points);
  const middle = getMiddle(box);
  const names = written.flatMap(({ chord }, part) =>
    chord ? [{ part, name: getNameBox(places[part]) }] : [],
  );
  const isAimed = names.some(({ name }) => contains(name, middle));
  const covered = names.filter(
    ({ name }) => contains(box, getMiddle(name)) || contains(name, middle),
  );
  return { parts: covered.map(({ part }) => part), isAimed };
}

export const eraseChords = (bar, parts) =>
  parts.reduce((current, part) => setChord(current, part, ""), bar);

/** L'accord écrit, pas toute sa place dans la case. */
function getNameBox(place) {
  const range = document.createRange();
  range.selectNodeContents(place);
  return range.getBoundingClientRect();
}

function getBox(points) {
  const [across, down] = [0, 1].map((axis) => points.map((point) => point[axis]));
  return {
    left: Math.min(...across),
    right: Math.max(...across),
    top: Math.min(...down),
    bottom: Math.max(...down),
  };
}

const getMiddle = ({ left, right, top, bottom }) => [(left + right) / 2, (top + bottom) / 2];
const contains = ({ left, right, top, bottom }, [x, y]) =>
  x >= left && x <= right && y >= top && y <= bottom;
