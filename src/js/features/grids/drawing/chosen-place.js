/** Place d'un accord dans une mesure découpée : celle qu'on touche, et celle à remplir. */
import { updateCssVariables } from "../../../shared/dom.js";
import { listParts } from "../../../shared/music/bar-places.js";
import { settings } from "../settings.js";
import { splitBar } from "./diagonal-bar.js";

const getAreas = (bar, meter) => splitBar(bar.length ? bar : [""], meter).areas;

/** Colore la place à remplir d'une mesure coupée en diagonales. */
export function createPlaceMark(bar, part, meter) {
  const areas = getAreas(bar, meter);
  const [left, bottom, right, top] = areas[part] || areas[0];
  const mark = document.createElement("i");
  mark.className = "chosen-place";
  updateCssVariables(mark, {
    "--left": `${(left + 1) * 50}%`,
    "--top": `${(1 - top) * 50}%`,
    "--width": `${(right - left) * 50}%`,
    "--height": `${(top - bottom) * 50}%`,
  });
  return mark;
}

/** Place la plus proche du doigt dans la case `cell`. */
export function findTouchedPlace(bar, cell, { clientX, clientY }, meter) {
  const { left, top, width, height } = cell.getBoundingClientRect();
  const across = (clientX - left) / width;
  const parts = listParts(bar);
  if (!settings.isDiagonal) {
    const beats = across * parts.reduce((sum, { length }) => sum + length, 0);
    return Math.max(0, parts.map(({ index }) => beats >= index).lastIndexOf(true));
  }
  const x = across * 2 - 1;
  const y = 1 - ((clientY - top) / height) * 2;
  const areas = getAreas(bar, meter);
  const distances = areas
    .slice(0, parts.length)
    .map(([areaLeft, bottom, right, areaTop]) =>
      Math.hypot(x - (areaLeft + right) / 2, y - (bottom + areaTop) / 2),
    );
  return distances.indexOf(Math.min(...distances));
}
