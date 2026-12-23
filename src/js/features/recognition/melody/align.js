/**
 * Ressemblance de deux mélodies, par alignement : le meilleur passage commun, avec quelques notes
 * en plus ou en moins. Boucles simples et tableaux typés : ce calcul est fait des milliers de fois.
 */

const SAME_NOTE = 2;
const SAME_NOTE_OTHER_OCTAVE = 1.3;
const HALF_TONE_AWAY = -0.5;
const OTHER_NOTE = -1;
const GAP = 1.2;

const SAME_INTERVAL = 2;
const CLOSE_INTERVAL = -0.4;
const OTHER_INTERVAL = -1;

const getMedian = (values) => [...values].sort((a, b) => a - b)[values.length >> 1];

/** Compare des hauteurs, transposées de chaque écart de `shifts`. Rend `{ score, shift }`. */
export function alignPitches(heard, melody, shifts) {
  const best = { score: 0, shift: shifts[0] };
  if (!heard.length || !melody.length) return best;
  const octaves = 12 * Math.round((getMedian(melody) - getMedian(heard)) / 12);
  const scores = new Float32Array(melody.length + 1);
  for (const shift of shifts) {
    scores.fill(0);
    for (const pitch of heard) {
      const score = alignPitch(pitch + octaves + shift, melody, scores);
      if (score > best.score) Object.assign(best, { score, shift });
    }
  }
  return best;
}

/** Ajoute une note entendue. `scores` : meilleur alignement qui finit à chaque note écrite. */
function alignPitch(pitch, melody, scores) {
  let best = 0;
  let diagonal = 0;
  let left = 0;
  for (let j = 1; j <= melody.length; j++) {
    const distance = Math.abs(melody[j - 1] - pitch);
    const above = scores[j];
    let score = diagonal + rateDistance(distance);
    if (above - GAP > score) score = above - GAP;
    if (left - GAP > score) score = left - GAP;
    if (score < 0) score = 0;
    diagonal = above;
    scores[j] = score;
    left = score;
    if (score > best) best = score;
  }
  return best;
}
function rateDistance(distance) {
  if (distance === 0) return SAME_NOTE;
  if (distance % 12 === 0) return SAME_NOTE_OTHER_OCTAVE;
  return distance === 1 ? HALF_TONE_AWAY : OTHER_NOTE;
}

/** Compare des écarts entre notes : marche dans n'importe quelle tonalité. Rend un score. */
export function alignIntervals(heard, melody) {
  const scores = new Float32Array(melody.length + 1);
  let best = 0;
  for (const interval of heard) {
    let diagonal = 0;
    let left = 0;
    for (let j = 1; j <= melody.length; j++) {
      const difference = Math.abs(melody[j - 1] - interval);
      const above = scores[j];
      let score = diagonal + rateInterval(difference);
      if (above - GAP > score) score = above - GAP;
      if (left - GAP > score) score = left - GAP;
      if (score < 0) score = 0;
      diagonal = above;
      scores[j] = score;
      left = score;
      if (score > best) best = score;
    }
  }
  return best;
}
function rateInterval(difference) {
  if (difference === 0) return SAME_INTERVAL;
  return difference === 1 ? CLOSE_INTERVAL : OTHER_INTERVAL;
}
