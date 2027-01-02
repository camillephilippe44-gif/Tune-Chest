/**
 * Un morceau d'une figure. Champs : id (catalogue), k (nombre de fois), m (mesures d'un tour, si ce
 * ne sont pas celles du catalogue), b (mesures en plus ou en moins), p (parties enlevées de chaque
 * tour, `[[], [2, 3]]`, voir units.js ; b en donne alors le total), n (remarque), rv (à revoir, marqué
 * pendant la soirée), hv (grille à vérifier, voir grid-check.js), t et key (titre et tonalité d'un
 * morceau que l'on n'a pas).
 */
import { findTune } from "../../../bridges/common.js";
import { describeTours, listUnits } from "./units.js";

const MAX_TIMES = 12;

export const getItemTune = ({ id }) => (id == null ? undefined : findTune(id));

/** `{ title, key, rhythm, … }`, même sans le morceau ; rien s'il a été supprimé du catalogue. */
export function describeItem(item) {
  const tune = getItemTune(item);
  if (tune) return tune;
  // « ? » : le rythme n'est pas connu, le titre suffit pour reconnaître un doublon.
  return item.t ? { title: item.t, key: item.key || "", rhythm: "?" } : undefined;
}

export function toggleReview(item) {
  if (item.rv) delete item.rv;
  else item.rv = 1;
}

export const getTourBars = (item) => item.m || Number(getItemTune(item)?.bars) || 0;
export const countItemBars = (item) =>
  Math.max(0, getTourBars(item) * (item.k || 1) + (item.b || 0));

/** « ×3 », « ×2 + AA′ », ou « ×3 − 8 mes. » si l'on n'a pas dit quelle partie. */
export function describeTimes(item) {
  const { k: times = 1, b: extra = 0 } = item;
  const units = item.p ? listItemUnits(item) : [];
  if (units.length) return describeTours(units, listRemoved(item));
  if (!extra) return `×${times}`;
  return `×${times} ${extra > 0 ? "+" : "−"} ${Math.abs(extra)} mes.`;
}

export function changeTimes(item, shift) {
  const times = Math.max(1, Math.min(MAX_TIMES, (item.k || 1) + shift));
  item.k = times;
  if (item.p) setRemoved(item, listRemoved(item));
}

// Parties
/** Parties d'un tour, `[{ name, bars }]` ; vide si l'on ne connaît pas sa durée. */
export function listItemUnits(item) {
  const tune = getItemTune(item);
  return listUnits({ bars: getTourBars(item), parts: tune?.parts, abc: tune?.abc });
}
/** Parties enlevées, tour par tour. */
export const listRemoved = ({ k: times = 1, p: removed = [] }) =>
  Array.from({ length: times }, (_, tour) => removed[tour] || []);

/** Enlève cette partie de ce tour, ou la remet ; un tour sans rien disparaît. */
export function toggleUnit(item, tour, unit) {
  const count = listItemUnits(item).length;
  const removed = listRemoved(item).map((missing, index) => {
    if (index !== tour) return missing;
    return missing.includes(unit)
      ? missing.filter((other) => other !== unit)
      : [...missing, unit].sort((a, b) => a - b);
  });
  const tours = removed.filter((missing) => missing.length < count);
  if (!tours.length) return;
  item.k = tours.length;
  setRemoved(item, tours);
}

/** `b` suit : une version de l'appli qui ne connaît pas les parties compte juste quand même. */
function setRemoved(item, removed) {
  const units = listItemUnits(item);
  const bars = removed.flat().reduce((total, unit) => total + (units[unit]?.bars || 0), 0);
  delete item.p;
  delete item.b;
  if (bars) Object.assign(item, { p: removed, b: -bars });
}

/** Mesures d'un tour : rien à garder si c'est celles du catalogue. */
export function setTourBars(item, bars) {
  // Les parties d'un tour d'une autre durée ne sont plus les mêmes.
  if (item.p && bars !== getTourBars(item)) setRemoved(item, []);
  if (!bars || bars === Number(getItemTune(item)?.bars)) delete item.m;
  else item.m = bars;
}
export function setRemark(target, text) {
  if (text) target.n = text;
  else delete target.n;
}
