/**
 * Choisit la suite d'accords qui va le mieux avec la mélodie. Chaque mesure est coupée en `slots` ;
 * chaque accord y reçoit une note, et changer d'accord coûte des points. Calcul pur.
 */
import { BLOCK_SIZE } from "../model/blocks.js";

const TOLERANCE = 1e-6;
const FIT = { root: 1.25, third: 1, fifth: 1, seventh: -0.2, outside: -0.8 };
const PREFERENCE_WEIGHT = 0.16;
const FOREIGN_COST = -0.3;
/** Points en plus pour la tonique ou la dominante, aux endroits où on les attend. */
const BONUS = { start: 0.3, cadence: 0.55, end: 1, halfCadence: 0.15, beforeCadence: 0.12 };
const CHANGE_COST = {
  simple: { atBar: 0.2, insideBar: 0.5 },
  rich: { atBar: 0.12, insideBar: 0.32 },
};
const NOISE = 0.1;

/** Nombre d'accords possibles par mesure. */
export function countSlots({ num, den }) {
  if (num === 9 && den === 8) return 3;
  if (num === 3) return den === 2 ? 3 : 1;
  return 2;
}

/**
 * `playedBars` : notes de chaque mesure, dans l'ordre joué ; `avoided` : `{ slots, cost, seed }`,
 * accords déjà proposés (avoid.js). Rend `[[{ candidate, notes }]]`, par mesure.
 */
export function chooseChords({ playedBars, meter, candidates, partCount, isRich, avoided }) {
  const slotCount = countSlots(meter);
  const slotLength = meter.length / slotCount;
  const random = createRandom(avoided?.seed || 0);
  const slots = playedBars.flatMap((notes, bar) =>
    Array.from({ length: slotCount }, (_, index) => {
      const place = describePlace({
        bar,
        index,
        slotCount,
        partCount,
        barCount: playedBars.length,
      });
      const heard = notes.filter(({ time }) => isWithin(time, index * slotLength, slotLength));
      const refused = avoided?.slots[bar * slotCount + index];
      const scores = candidates.map((candidate) => {
        const score = scoreFit(heard, candidate) + scorePlace(candidate, place);
        if (!avoided) return score;
        const cost = refused?.has(candidate.name) ? avoided.cost : 0;
        return score - cost + (random() - 0.5) * NOISE;
      });
      return { notes: heard, scores, isBarStart: index === 0 };
    }),
  );
  const path = findBestPath(slots, isRich ? CHANGE_COST.rich : CHANGE_COST.simple);
  return playedBars.map((_, bar) =>
    Array.from({ length: slotCount }, (__, index) => {
      const slot = bar * slotCount + index;
      return { candidate: candidates[path[slot]], notes: slots[slot].notes };
    }),
  );
}

const isWithin = (time, start, length) =>
  time >= start - TOLERANCE && time < start + length - TOLERANCE;

/** Suite de nombres entre 0 et 1, toujours la même pour une même graine. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

function describePlace({ bar, index, slotCount, partCount, barCount }) {
  const part = Math.min(partCount - 1, Math.floor((bar * partCount) / Math.max(1, barCount)));
  const isBarEnd = index === slotCount - 1;
  return {
    part,
    lastPart: partCount - 1,
    barInBlock: bar % BLOCK_SIZE,
    isBarStart: index === 0,
    isBarEnd,
    isTuneEnd: isBarEnd && bar === barCount - 1,
  };
}

/** Part des notes qui vont avec l'accord, entre -0,8 et 1,25. */
function scoreFit(notes, { root, type, triad }) {
  let score = 0;
  let total = 0;
  for (const { note, weight } of notes) {
    total += weight;
    score += weight * FIT[findRole(note, { root, type, triad })];
  }
  return total ? score / total : 0;
}
function findRole(note, { root, type, triad }) {
  const role = Object.keys(triad).find((name) => triad[name] === note);
  if (role) return role;
  return type !== "m" && note === (root + 10) % 12 ? "seventh" : "outside";
}

function scorePlace({ parts }, place) {
  const { part, lastPart, barInBlock, isBarStart, isBarEnd, isTuneEnd } = place;
  const { preference, isTonic, isDominant } = parts[part] || {};
  let score = preference === undefined ? FOREIGN_COST : preference * PREFERENCE_WEIGHT;
  if (isTonic && barInBlock === 7 && isBarEnd) score += BONUS.cadence;
  if (isTonic && barInBlock === 0 && isBarStart) score += BONUS.start;
  if (isTuneEnd && parts[lastPart]?.isTonic) score += BONUS.end;
  if (isDominant && barInBlock === 3 && isBarEnd) score += BONUS.halfCadence;
  if (isDominant && barInBlock === 6 && isBarEnd) score += BONUS.beforeCadence;
  return score;
}

/** Meilleure suite de bout en bout (algorithme de Viterbi) : un numéro d'accord par `slot`. */
function findBestPath(slots, { atBar, insideBar }) {
  let totals = slots[0].scores;
  const origins = slots.slice(1).map(({ scores, isBarStart }) => {
    const cost = isBarStart ? atBar : insideBar;
    const choices = scores.map((_, to) =>
      findMaximum(totals.map((total, from) => total - (from === to ? 0 : cost))),
    );
    totals = choices.map(({ value }, to) => value + scores[to]);
    return choices.map(({ index }) => index);
  });
  const path = [findMaximum(totals).index];
  for (const origin of origins.reverse()) path.unshift(origin[path[0]]);
  return path;
}
function findMaximum(values) {
  const value = Math.max(...values);
  return { value, index: values.indexOf(value) };
}
