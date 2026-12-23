/**
 * Place dans la grille d'un instant de la musique, et l'inverse. `score` : mesures de la partition,
 * lues par `measureScore` (js/shared/legacy-grids.js). Les durées sont en rondes.
 */
import { countEighths } from "../../../shared/chord-timing.js";
import { listPlayedBars } from "../model/blocks.js";

const ROUNDING = 1e-9;

/** Rang du dernier élément dont la valeur ne dépasse pas `limit` ; 0 s'il n'y en a pas. */
function findLastUpTo(items, limit, getValue) {
  let [low, high] = [0, items.length - 1];
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (getValue(items[middle]) <= limit) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Vrai si la grille et la partition jouent autant de mesures : elles se suivent une à une. */
function getMatchingBars(grid, { playedBars }) {
  const gridBars = listPlayedBars(grid);
  const isMatching = playedBars && gridBars.length > 0 && gridBars.length === playedBars.length;
  return isMatching ? gridBars : null;
}

const findWrittenBar = ({ marks }, position) =>
  marks[findLastUpTo(marks, position, (mark) => mark.position)].bar;

/** `partCount` : nombre de parties du morceau. Rend `{ bar, eighth }` : mesure, et croche dedans. */
export function findPlayedBar(grid, score, time, partCount) {
  const elapsed = Math.max(0, (time - score.pickup) / score.barLength);
  const order = Math.floor(elapsed);
  const bar = findTimedBar(grid, score, time) ?? guessBar(grid.m.length, order, score, partCount);
  return {
    bar: Math.min(grid.m.length - 1, bar),
    eighth: (elapsed - order) * countEighths(score.barLength),
  };
}

function findTimedBar(grid, score, time) {
  if (!score.marks.length) return null;
  const moment = score.times[findLastUpTo(score.times, time + ROUNDING, (item) => item.time)];
  const bar = getMatchingBars(grid, score)?.[moment.order];
  if (bar != null) return bar;
  return moment.position == null ? null : findWrittenBar(score, moment.position);
}

/** Sans le détail des notes : on suppose que les parties sont toutes jouées deux fois, ou une. */
function guessBar(gridLength, order, { barCount }, partCount) {
  if (barCount <= gridLength) return order;
  if (barCount !== 2 * gridLength) return order % gridLength;
  const partLength = Math.max(1, Math.round(gridLength / Math.max(1, partCount || 1)));
  return Math.floor(order / (2 * partLength)) * partLength + (order % partLength);
}

/** Moment où une mesure de la grille est jouée pour la première fois. */
export function findBarStart(grid, score, bar) {
  if (score.marks.length) {
    const matchingBars = getMatchingBars(grid, score);
    const first = score.times.find(({ position, order }) => {
      if (position == null) return false;
      return (matchingBars ? matchingBars[order] : findWrittenBar(score, position)) === bar;
    });
    if (first) return first.time;
  }
  return score.pickup + score.barLength * bar;
}
