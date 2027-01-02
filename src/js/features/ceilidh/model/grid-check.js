/**
 * « Grille à vérifier » : un morceau dont l'harmonie demande l'attention des accompagnateurs. `hv`,
 * dans le morceau d'une figure : 1, ou le petit mot qui dit pourquoi.
 */
import { listPrograms } from "./programs.js";
import { listPlaces } from "./repeats.js";

export const isGridToCheck = ({ hv: mark }) => Boolean(mark);
export const getGridNote = ({ hv: mark }) => (typeof mark === "string" ? mark : "");

export function toggleGridCheck(item) {
  if (item.hv) delete item.hv;
  else item.hv = 1;
}
export function setGridNote(item, note) {
  item.hv = note || 1;
}

/** « 🎸 Grille à vérifier : passe en La », ou rien. */
export function describeGridCheck(item) {
  if (!isGridToCheck(item)) return "";
  const note = getGridNote(item);
  return `🎸 Grille à vérifier${note ? ` : ${note}` : ""}`;
}

/** Places marquées d'un programme, une par morceau : voir `listPlaces`. */
export function listGridChecks(program) {
  const places = new Map();
  for (const place of listPlaces(program)) {
    const key = String(place.item.id ?? place.item.t);
    if (isGridToCheck(place.item) && !places.has(key)) places.set(key, place);
  }
  return [...places.values()];
}

/** Un morceau que l'on ajoute reprend le repère du dernier programme où il est joué. */
export function recallGridCheck(item) {
  if (item.id == null) return;
  const former = listPrograms()
    .flatMap(listPlaces)
    .filter(({ item: other }) => other !== item && String(other.id) === String(item.id));
  const mark = former[former.length - 1]?.item.hv;
  if (mark) item.hv = mark;
}
