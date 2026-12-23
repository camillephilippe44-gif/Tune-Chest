/** Durée de la croche et mesure d'un enregistrement, d'après ses notes. */

/** Durée de la croche quand il y a trop peu de notes, en secondes. */
const DEFAULT_EIGHTH = 0.3;
const FEWEST_NOTES = 4;

/** Temps entre le début de chaque note et celui de la suivante. */
const listGaps = (notes) =>
  notes.map((note, index) => (index + 1 < notes.length ? notes[index + 1].t - note.t : note.d));

export function estimateEighth(notes) {
  const gaps = listGaps(notes).filter((gap) => gap > 0.05 && gap < 1.5);
  if (gaps.length < FEWEST_NOTES) return DEFAULT_EIGHTH;
  let best = DEFAULT_EIGHTH;
  let bestScore = -1;
  for (let eighth = 0.12; eighth <= 0.45; eighth += 0.004) {
    const fitting = gaps.filter((gap) => isMultiple(gap / eighth)).length;
    const score = fitting / gaps.length + eighth * 0.05;
    if (score <= bestScore) continue;
    bestScore = score;
    best = eighth;
  }
  return best;
}
function isMultiple(ratio) {
  const count = Math.round(ratio);
  return count >= 1 && count <= 8 && Math.abs(ratio - count) < 0.18 * Math.max(1, count * 0.5);
}

/** Jig ou reel, selon la place des notes longues. */
export function guessRhythm(notes, eighth) {
  let position = 0;
  const longNotes = [];
  for (const gap of listGaps(notes)) {
    const length = Math.max(1, Math.round(gap / eighth));
    if (length >= 2) longNotes.push(position);
    position += length;
  }
  if (longNotes.length < FEWEST_NOTES) return "reel";
  const getShare = (size) =>
    longNotes.filter((start) => start % size === 0).length / longNotes.length;
  const byThree = getShare(3);
  return byThree > getShare(4) + 0.2 && byThree > 0.7 ? "jig" : "reel";
}
