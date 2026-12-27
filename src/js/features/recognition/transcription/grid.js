/**
 * Place les notes entendues sur les croches des mesures. Le musicien ralentit, accélère, orne, et
 * le micro se trompe parfois : on cherche, parmi toutes les écritures, celle qui suit le mieux le
 * jeu et les habitudes des partitions du même rythme (meters.js).
 */
import { getPlacementCost } from "./meters.js";

/** Durées de la croche essayées, en secondes ; chacune est 4 % plus longue que la précédente. */
const SHORTEST_EIGHTH = 0.1;
const TEMPO_STEP = 1.04;
const EIGHTHS = Array.from({ length: 42 }, (_, i) => SHORTEST_EIGHTH * TEMPO_STEP ** i);
/** Coût pour passer au tempo voisin, puis au suivant. */
const TEMPO_COSTS = [0, 2.5, 5];
const LONGEST = 8;
/** Petites notes d'ornement, en part de croche. */
const ORNAMENT = 0.42;

/** Écart accepté entre la durée jouée et la durée écrite, en croches. */
const getTolerance = (length) => 0.1 + 0.05 * length;

/**
 * Façons d'écrire les notes qui commencent à `index`. `read(gaps, pitches)` rend
 * `{ parts: [{ pitches, length }], cost }`, ou rien ; `gaps` en croches. Sans `length`, la durée
 * est libre.
 */
const PATTERNS = [
  { size: 1, read: (gaps, [pitch]) => ({ pitch, cost: 0 }) },
  // Petite note, puis la vraie.
  { size: 2, read: ([first], [, pitch]) => first < ORNAMENT && { pitch, cost: 1 } },
  // Bruit ou coup d'archet à la fin de la note.
  { size: 2, read: ([, last], [pitch]) => last < ORNAMENT && { pitch, cost: 1.2 } },
  { size: 2, read: readUnevenPair },
  { size: 3, read: readTriplet },
  { size: 3, read: readCut },
  { size: 5, read: readRoll },
];

/** Deux croches inégales : le balancement ne s'écrit pas. */
function readUnevenPair([first, second], [a, b]) {
  if (first < ORNAMENT || second < ORNAMENT) return null;
  if (Math.abs(first - second) < 0.25) return null;
  const parts = [createPart([a], 1), createPart([b], 1)];
  return { parts, cost: first > second ? 0.5 : 1.5 };
}
function readTriplet(gaps, pitches) {
  if (gaps.some((gap) => gap < 0.45 || gap > 0.9)) return null;
  return { parts: [createPart(pitches, 2)], cost: 1.8 };
}
/** La même note, coupée par une petite note. */
function readCut([, middle], [pitch, , last]) {
  return middle < ORNAMENT && pitch === last ? { pitch, cost: 1.4 } : null;
}
/** Roulé : la même note trois fois, séparées par deux petites notes. */
function readRoll([, cut, , tap], [pitch, , middle, , last]) {
  const isRoll = cut < ORNAMENT && tap < ORNAMENT && pitch === middle && pitch === last;
  return isRoll ? { pitch, cost: 0.6 } : null;
}
const createPart = (pitches, length) => ({ pitches, length });

/**
 * Rend `{ events: [{ start, length, pitches }], cost }` : `start` en croches depuis le début de la
 * première mesure ; trois hauteurs = un triolet. `firstPosition` : place imposée à la première note.
 */
export function placeOnGrid(notes, meter, firstPosition = null) {
  const gaps = notes.map((note, i) => (i + 1 < notes.length ? notes[i + 1].t - note.t : note.d));
  const width = meter.length * EIGHTHS.length;
  const costs = Array.from({ length: notes.length + 1 }, () =>
    new Float64Array(width).fill(Infinity),
  );
  const steps = Array.from({ length: notes.length + 1 }, () => new Array(width));
  for (let position = 0; position < meter.length; position++) {
    if (firstPosition !== null && position !== firstPosition) continue;
    costs[0].fill(
      getStartCost(position, meter),
      position * EIGHTHS.length,
      (position + 1) * EIGHTHS.length,
    );
  }
  for (let index = 0; index < notes.length; index++) {
    for (let tempo = 0; tempo < EIGHTHS.length; tempo++) {
      for (const writing of listWritings(notes, gaps, index, EIGHTHS[tempo])) {
        advance({ index, tempo, writing });
      }
    }
  }
  return readBestPath();

  function advance({ index, tempo, writing }) {
    const target = index + writing.size;
    for (let position = 0; position < meter.length; position++) {
      const before = costs[index][position * EIGHTHS.length + tempo];
      if (before === Infinity) continue;
      const placement = getPartsCost(writing.parts, position, meter);
      const next = (position + writing.length) % meter.length;
      const cost = before + writing.cost + placement;
      TEMPO_COSTS.forEach((tempoCost, change) => {
        for (const nextTempo of new Set([tempo - change, tempo + change])) {
          if (nextTempo < 0 || nextTempo >= EIGHTHS.length) continue;
          const state = next * EIGHTHS.length + nextTempo;
          if (cost + tempoCost >= costs[target][state]) continue;
          costs[target][state] = cost + tempoCost;
          steps[target][state] = { index, state: position * EIGHTHS.length + tempo, writing };
        }
      });
    }
  }

  function readBestPath() {
    const last = costs[notes.length];
    let state = last.indexOf(Math.min(...last));
    const cost = last[state];
    const writings = [];
    let index = notes.length;
    while (index > 0) {
      const step = steps[index][state];
      writings.unshift(step.writing);
      ({ index, state } = step);
    }
    return { events: toEvents(writings, Math.floor(state / EIGHTHS.length)), cost };
  }
}

/** On commence d'habitude au début d'une mesure, ou par une ou deux notes d'élan. */
function getStartCost(position, { length, beat }) {
  if (position === 0) return 0;
  const before = length - position;
  if (before === 1) return 3.5;
  return before === beat ? 4 : 8;
}

function listWritings(notes, gaps, index, eighth) {
  const writings = [];
  for (const { size, read } of PATTERNS) {
    if (index + size > notes.length) continue;
    const played = gaps.slice(index, index + size).map((gap) => gap / eighth);
    const pitches = notes.slice(index, index + size).map(({ p }) => p);
    const writing = read(played, pitches);
    if (!writing) continue;
    const total = played.reduce((sum, gap) => sum + gap, 0);
    const isLast = index + size === notes.length;
    for (const parts of listParts(writing, total)) {
      const length = parts.reduce((sum, part) => sum + part.length, 0);
      const error = (total - length) / getTolerance(length);
      // La dernière note est souvent tenue, ou coupée.
      const cost = writing.cost + (isLast ? 0.1 : 1.5) * error * error;
      writings.push({ size, parts, length, cost });
    }
  }
  return writings;
}

function listParts({ parts, pitch }, total) {
  if (parts) return [parts];
  const nearest = Math.min(LONGEST, Math.max(1, Math.round(total)));
  return [nearest - 1, nearest, nearest + 1]
    .filter((length) => length >= 1 && length <= LONGEST)
    .map((length) => [createPart([pitch], length)]);
}

function getPartsCost(parts, start, meter) {
  let position = start;
  let cost = 0;
  for (const { length } of parts) {
    cost += getPlacementCost(meter, position, length);
    position = (position + length) % meter.length;
  }
  return cost;
}

function toEvents(writings, start) {
  let position = start;
  return writings
    .flatMap(({ parts }) => parts)
    .map(({ pitches, length }) => {
      const event = { start: position, length, pitches };
      position += length;
      return event;
    });
}
