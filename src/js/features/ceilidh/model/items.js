/**
 * Un morceau d'une figure. Champs : id (catalogue), k (nombre de fois), m (mesures d'un tour, si ce
 * ne sont pas celles du catalogue), b (mesures en plus ou en moins à la fin), n (remarque), t et key
 * (titre et tonalité d'un morceau que l'on n'a pas).
 */
import { findTune } from "../../../bridges/common.js";

const PART_BARS = 8;
const MAX_TIMES = 12;

export const getItemTune = ({ id }) => (id == null ? undefined : findTune(id));

/** `{ title, key, rhythm, … }`, même sans le morceau ; rien s'il a été supprimé du catalogue. */
export function describeItem(item) {
  const tune = getItemTune(item);
  if (tune) return tune;
  // « ? » : le rythme n'est pas connu, le titre suffit pour reconnaître un doublon.
  return item.t ? { title: item.t, key: item.key || "", rhythm: "?" } : undefined;
}

export const getTourBars = (item) => item.m || Number(getItemTune(item)?.bars) || 0;
export const countItemBars = (item) =>
  Math.max(0, getTourBars(item) * (item.k || 1) + (item.b || 0));

/** « ×3 », « ×3 + 8 mes. », « ×3 − 8 mes. » */
export function describeTimes({ k: times = 1, b: extra = 0 }) {
  if (!extra) return `×${times}`;
  return `×${times} ${extra > 0 ? "+" : "−"} ${Math.abs(extra)} mes.`;
}

export function changeTimes(item, shift) {
  item.k = Math.max(1, Math.min(MAX_TIMES, (item.k || 1) + shift));
}
/** Une partie jouée en plus ou en moins. */
export function addPart(item, direction) {
  item.b = (item.b || 0) + direction * PART_BARS;
  if (!item.b) delete item.b;
}
/** Mesures d'un tour : rien à garder si c'est celles du catalogue. */
export function setTourBars(item, bars) {
  if (!bars || bars === Number(getItemTune(item)?.bars)) delete item.m;
  else item.m = bars;
}
export function setRemark(target, text) {
  if (text) target.n = text;
  else delete target.n;
}
