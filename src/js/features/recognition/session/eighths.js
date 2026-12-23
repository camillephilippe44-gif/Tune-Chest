/** Place de chaque croche dans un son, sans rien savoir du morceau. */

/** Croches possibles, en secondes ; la plus courante d'abord dans les calculs. */
const SHORTEST = 0.1;
const LONGEST = 0.3;
const LENGTH_STEP = 0.0025;
const USUAL = 0.155;
const USUAL_SPREAD = 0.35;
const MAX_LENGTHS = 3;
/** Deux durées plus proches que cela sont la même hypothèse. */
const SAME_LENGTH = 0.12;
const MULTIPLES = 8;
const NEIGHBOURHOOD = 25;
/** Prix d'une croche plus courte ou plus longue que prévu. */
const IRREGULARITY_COST = 12;

/** Rend `[{ length, times }]` : jusqu'à trois hypothèses, `times` en instants du chroma. */
export function findEighths(chroma) {
  const onsets = measureOnsets(chroma);
  return listLikelyLengths(onsets, chroma.step).map((length) => ({
    length,
    times: placeEighths(onsets, length / chroma.step),
  }));
}

/** Attaque des notes à chaque instant, par rapport à ce qui l'entoure. */
function measureOnsets({ strengths, count }) {
  const rises = new Float32Array(count);
  for (let frame = 2; frame < count; frame++) {
    let rise = 0;
    for (let note = 0; note < 12; note++) {
      const change = strengths[frame * 12 + note] - strengths[(frame - 2) * 12 + note];
      if (change > 0) rise += change;
    }
    rises[frame] = rise;
  }
  return rises.map((rise, frame) => {
    const around = rises.subarray(Math.max(0, frame - NEIGHBOURHOOD), frame + NEIGHBOURHOOD);
    let sum = 0;
    for (const value of around) sum += value;
    return Math.max(0, rise / (sum / around.length + 1e-9) - 1);
  });
}

/** Durées qui se répètent le plus. */
function listLikelyLengths(onsets, step) {
  const candidates = [];
  for (let length = SHORTEST; length <= LONGEST; length += LENGTH_STEP) {
    let score = 0;
    for (let multiple = 1; multiple <= MULTIPLES; multiple++) {
      score += measureRepetition(onsets, (length / step) * multiple) / Math.sqrt(multiple);
    }
    const distance = Math.log(length / USUAL) / USUAL_SPREAD;
    candidates.push({ length, score: score * Math.exp(-0.5 * distance ** 2) });
  }
  candidates.sort((a, b) => b.score - a.score);
  const lengths = [];
  for (const { length } of candidates) {
    const isNew = lengths.every((other) => Math.abs(Math.log(other / length)) > SAME_LENGTH);
    if (isNew) lengths.push(length);
    if (lengths.length === MAX_LENGTHS) break;
  }
  return lengths;
}
function measureRepetition(onsets, delay) {
  const whole = Math.floor(delay);
  const part = delay - whole;
  let sum = 0;
  for (let frame = 0; frame + whole + 1 < onsets.length; frame++) {
    const later = onsets[frame + whole] * (1 - part) + onsets[frame + whole + 1] * part;
    sum += onsets[frame] * later;
  }
  return sum / Math.max(1, onsets.length - whole);
}

/** Suite d'instants la plus régulière qui tombe sur les attaques. */
function placeEighths(onsets, length) {
  const count = onsets.length;
  const scores = new Float32Array(count);
  const previous = new Int32Array(count).fill(-1);
  const shortest = Math.round(length * 0.7);
  const longest = Math.round(length * 1.4);
  for (let frame = 0; frame < count; frame++) {
    let best = 0;
    for (let gap = shortest; gap <= longest && gap <= frame; gap++) {
      const score = scores[frame - gap] - IRREGULARITY_COST * Math.log(gap / length) ** 2;
      if (score <= best) continue;
      best = score;
      previous[frame] = frame - gap;
    }
    scores[frame] = onsets[frame] + best;
  }
  let end = count - 1;
  for (let frame = Math.max(0, count - Math.round(length * 1.5)); frame < count; frame++) {
    if (scores[frame] > scores[end]) end = frame;
  }
  const times = [];
  for (let frame = end; frame >= 0; frame = previous[frame]) times.push(frame);
  return times.reverse();
}
