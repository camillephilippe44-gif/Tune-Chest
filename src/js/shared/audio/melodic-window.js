/** Passage le plus « mélodique » d'une suite de notes. Testé par tests/unit/recorder.test.mjs. */
const WINDOW_NOTES = 30;
const STEP_NOTES = 5;
/** En dessous, toutes les notes servent. */
const FEW_NOTES = 34;
const SHORTEST_NOTE = 0.07;
const LONGEST_NOTE = 0.6;
const CLOSE_SEMITONES = 5;
const FAR_SEMITONES = 12;

/** Début de la meilleure fenêtre de 30 notes : `{ p: hauteur, d: durée }`, nettes et voisines. */
export function findMelodicWindow(notes) {
  if (notes.length <= FEW_NOTES) return 0;
  let best = 0;
  let bestScore = -1;
  for (let start = 0; start + WINDOW_NOTES <= notes.length; start += STEP_NOTES) {
    const score = rateNotes(notes.slice(start, start + WINDOW_NOTES));
    if (score <= bestScore) continue;
    bestScore = score;
    best = start;
  }
  return best;
}

function rateNotes(notes) {
  return notes.reduce((score, note, index) => {
    const isClear = note.d >= SHORTEST_NOTE && note.d <= LONGEST_NOTE;
    return score + (isClear ? 1 : 0) + (index ? rateInterval(notes[index - 1], note) : 0);
  }, 0);
}

function rateInterval(previous, note) {
  const semitones = Math.abs(note.p - previous.p);
  if (semitones <= CLOSE_SEMITONES) return 0.6;
  return semitones > FAR_SEMITONES ? -1 : 0;
}
