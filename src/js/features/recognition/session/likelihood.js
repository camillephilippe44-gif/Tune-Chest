/** Pour chaque croche entendue, à quel point chacune des douze notes est vraisemblable. */

/** Croches voisines : une note qui y est tout le temps est un bourdon ou un accord tenu. */
const NEIGHBOURHOOD = 30;
const DRONE_SHARE = 0.6;
const LOWEST = -1;
const HIGHEST = 2.2;

/** Rend `{ values, count }` : douze valeurs par croche, autour de zéro. */
export function rateNotes({ strengths }, times) {
  const count = Math.max(0, times.length - 1);
  const averages = averageByEighth(strengths, times, count);
  const values = removeDrones(averages, count);
  for (let start = 0; start < values.length; start += 12) {
    normalize(values.subarray(start, start + 12));
  }
  return { values, count };
}

function averageByEighth(strengths, times, count) {
  const averages = new Float32Array(count * 12);
  for (let eighth = 0; eighth < count; eighth++) {
    const [from, to] = [times[eighth], times[eighth + 1]];
    for (let note = 0; note < 12; note++) {
      let sum = 0;
      for (let frame = from; frame < to; frame++) sum += strengths[frame * 12 + note];
      averages[eighth * 12 + note] = sum / (to - from);
    }
  }
  return averages;
}

function removeDrones(averages, count) {
  const values = new Float32Array(averages.length);
  for (let eighth = 0; eighth < count; eighth++) {
    const from = Math.max(0, eighth - NEIGHBOURHOOD);
    const to = Math.min(count, eighth + NEIGHBOURHOOD);
    for (let note = 0; note < 12; note++) {
      let sum = 0;
      for (let other = from; other < to; other++) sum += averages[other * 12 + note];
      const index = eighth * 12 + note;
      values[index] = averages[index] - (DRONE_SHARE * sum) / (to - from);
    }
  }
  return values;
}

/** Même échelle pour toutes les croches, fortes ou faibles. */
function normalize(values) {
  let mean = 0;
  for (const value of values) mean += value / 12;
  let variance = 0;
  for (const value of values) variance += (value - mean) ** 2;
  const spread = Math.sqrt(variance / 12) + 1e-9;
  for (let note = 0; note < 12; note++) {
    values[note] = Math.max(LOWEST, Math.min(HIGHEST, (values[note] - mean) / spread));
  }
}
