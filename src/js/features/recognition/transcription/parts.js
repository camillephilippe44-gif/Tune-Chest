/**
 * Mesures, puis parties : ce qui est joué deux fois ne s'écrit qu'une fois, avec des reprises.
 * Les deux passages se corrigent l'un l'autre.
 */
import { getPlacementCost } from "./meters.js";

const PART_LENGTH = 8;
const SHORT_PART_LENGTH = 4;
/** Part des croches pareilles pour que deux passages soient le même. */
const SAME = 0.6;
const SAME_SHORT = 0.82;
/** Fin différente la deuxième fois. */
const OTHER_ENDING = 0.35;
const SAME_BEFORE_ENDING = 0.72;

/**
 * Coupe les notes du morceau (grid.js) en mesures de `{ pitches, length, isTied }`.
 * Rend `{ pickup, bars }` : `pickup`, les notes d'élan avant la première mesure.
 */
export function cutIntoBars(events, { length: barLength }) {
  const bars = [];
  const add = (index, item) => (bars[index] ??= []).push(item);
  events.forEach(({ start, length, pitches }, index) => {
    const isLast = index === events.length - 1;
    let position = start;
    let left = length;
    while (left > 0) {
      const room = barLength - (position % barLength);
      const taken = isLast ? room : Math.min(left, room);
      left = isLast ? 0 : left - taken;
      add(Math.floor(position / barLength), { pitches, length: taken, isTied: left > 0 });
      position += taken;
    }
  });
  const hasPickup = events[0].start > 0 && bars.length > 1;
  return { pickup: hasPickup ? bars[0] : [], bars: hasPickup ? bars.slice(1) : bars };
}

/** Rend `[{ bars, isRepeated, endings }]` ; `endings` : les deux dernières mesures, si autres. */
export function findParts(bars, meter) {
  const parts = [];
  let start = 0;
  while (start < bars.length) {
    const rest = bars.slice(start);
    if (parts.length > 1 && isTuneAgain(rest, parts[0])) break;
    const length = findRepeatedLength(rest);
    if (length) {
      parts.push(joinPasses(rest.slice(0, length), rest.slice(length, 2 * length), meter));
      start += 2 * length;
    } else {
      parts.push({ bars: rest.slice(0, PART_LENGTH), isRepeated: false });
      start += PART_LENGTH;
    }
  }
  return parts;
}

/** Le morceau recommence : on a déjà tout écrit. */
const isTuneAgain = (bars, first) =>
  bars.length < first.bars.length / 2 ||
  compareAll(first.bars, bars) >= (bars.length < first.bars.length ? SAME_SHORT : SAME);

function findRepeatedLength(bars) {
  const isPlayedTwice = (length, limit) =>
    bars.length >= 2 * length - 1 &&
    compareAll(bars.slice(0, length), bars.slice(length, 2 * length)) >= limit;
  if (isPlayedTwice(SHORT_PART_LENGTH, SAME_SHORT)) return SHORT_PART_LENGTH;
  return isPlayedTwice(PART_LENGTH, SAME) ? PART_LENGTH : 0;
}

function joinPasses(first, second, meter) {
  const last = first.length - 1;
  const hasOtherEnding =
    second.length > last &&
    compareBars(first[last], second[last]) <= OTHER_ENDING &&
    compareAll(first.slice(0, last), second.slice(0, last)) >= SAME_BEFORE_ENDING;
  const joined = first.map((bar, index) => chooseBar(bar, second[index], meter));
  if (!hasOtherEnding) return { bars: joined, isRepeated: true };
  return { bars: joined.slice(0, last), isRepeated: true, endings: [first[last], second[last]] };
}

/** De deux mesures qui devraient être pareilles, la plus habituelle. */
function chooseBar(first, second, meter) {
  return second && getOddness(second, meter) < getOddness(first, meter) ? second : first;
}
function getOddness(bar, meter) {
  let position = 0;
  let cost = 0;
  for (const { length, isTied, pitches } of bar) {
    cost += getPlacementCost(meter, position, length) + (isTied ? 3 : 0);
    if (pitches.length > 1) cost += 1;
    position += length;
  }
  return cost;
}

function compareAll(first, second) {
  const count = Math.min(first.length, second.length);
  if (!count) return 0;
  let total = 0;
  for (let index = 0; index < count; index++) total += compareBars(first[index], second[index]);
  return total / count;
}

function compareBars(first, second) {
  const before = listEighths(first);
  const after = listEighths(second);
  const same = before.filter((pitch, index) => pitch === after[index]).length;
  return same / Math.max(before.length, after.length);
}
const listEighths = (bar) =>
  bar.flatMap(({ pitches, length }) => new Array(length).fill(pitches[0]));
