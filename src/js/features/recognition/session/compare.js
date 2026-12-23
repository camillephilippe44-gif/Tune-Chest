/**
 * Comparaison d'un son avec les morceaux : un tri rapide sur toute la base, puis un examen précis
 * des meilleurs. Boucles simples et tableaux typés : des millions de notes sont comparées.
 */
import { pause } from "../pause.js";

const NOTES = 12;
/** Tri rapide : par groupes de quatre croches, dix groupes par phrase. */
const GROUP = 4;
const GROUPS_PER_PHRASE = 10;
const FAST_GAP = 1.2;
const LARGE_INDEX = 1e6;
/** Examen précis : par phrases de quarante croches. */
const PHRASE = 40;
const SHORTEST_PHRASE = 20;
const FINE_GAP = 1.1;
const NEVER = -1e9;

const groupScores = new Float32Array(NOTES ** GROUP);
const fineScores = new Float32Array(1300);

/** Rend un score par version. `shift` : demi-tons entre le son et la partition. */
export async function rankVersions(heard, { codes, starts }, shift) {
  const versionCount = starts.length - 1;
  const groupCount = Math.floor(heard.count / GROUP);
  const totals = new Float32Array(versionCount);
  let previous = new Float32Array(codes.length);
  let current = new Float32Array(codes.length);

  for (let group = 0; group < groupCount; group++) {
    rateGroups(heard.values, group * GROUP * NOTES, shift);
    const isPhraseStart = group % GROUPS_PER_PHRASE === 0;
    extend(codes, previous, current, isPhraseStart);
    [previous, current] = [current, previous];
    const isPhraseEnd = group % GROUPS_PER_PHRASE === GROUPS_PER_PHRASE - 1;
    if (isPhraseEnd || group === groupCount - 1) addBest(previous, starts, totals);
    if (codes.length > LARGE_INDEX && group % 4 === 3) await pause();
  }
  return totals.map((total) => total / (groupCount * GROUP));
}

/** Remplit `groupScores` : la note de chaque groupe possible de quatre croches. */
function rateGroups(values, start, shift) {
  const rate = (eighth, note) => values[start + eighth * NOTES + ((note + shift) % NOTES)];
  let code = 0;
  for (let a = 0; a < NOTES; a++) {
    for (let b = 0; b < NOTES; b++) {
      for (let c = 0; c < NOTES; c++) {
        const score = rate(0, a) + rate(1, b) + rate(2, c);
        for (let d = 0; d < NOTES; d++) groupScores[code++] = score + rate(3, d);
      }
    }
  }
}

/** Avance d'un groupe : on vient de quatre croches plus tôt, ou de trois ou cinq, plus cher. */
function extend(codes, previous, current, isPhraseStart) {
  const alone = isPhraseStart ? codes.length : Math.min(5, codes.length);
  for (let i = 0; i < alone; i++) current[i] = groupScores[codes[i]];
  for (let i = alone; i < codes.length; i++) {
    let best = previous[i - 4];
    const shorter = previous[i - 3] - FAST_GAP;
    const longer = previous[i - 5] - FAST_GAP;
    if (shorter > best) best = shorter;
    if (longer > best) best = longer;
    current[i] = best + groupScores[codes[i]];
  }
}

function addBest(scores, starts, totals) {
  for (let version = 0; version < totals.length; version++) {
    let best = NEVER;
    for (let i = starts[version]; i < starts[version + 1]; i++) {
      if (scores[i] > best) best = scores[i];
    }
    totals[version] += best;
  }
}

/** Score d'une version : chaque phrase est placée au mieux, notes en plus ou en moins tolérées. */
export function compareClosely(heard, notes, shift) {
  let total = 0;
  for (let start = 0; start === 0 || start + SHORTEST_PHRASE < heard.count; start += PHRASE) {
    const isLast = heard.count - start - PHRASE < SHORTEST_PHRASE;
    const end = isLast ? heard.count : start + PHRASE;
    total += placePhrase(heard.values, start, end, notes, shift);
  }
  return total / heard.count;
}

function placePhrase(values, start, end, notes, shift) {
  const count = notes.length;
  const scores = fineScores.fill(0, 0, count + 1);
  for (let eighth = start; eighth < end; eighth++) {
    let diagonal = scores[0];
    scores[0] = diagonal - FINE_GAP;
    for (let i = 1; i <= count; i++) {
      const above = scores[i];
      let score = diagonal + values[eighth * NOTES + ((notes[i - 1] + shift) % NOTES)];
      if (above - FINE_GAP > score) score = above - FINE_GAP;
      if (scores[i - 1] - FINE_GAP > score) score = scores[i - 1] - FINE_GAP;
      scores[i] = score;
      diagonal = above;
    }
  }
  let best = NEVER;
  for (let i = 0; i <= count; i++) if (scores[i] > best) best = scores[i];
  return best;
}
