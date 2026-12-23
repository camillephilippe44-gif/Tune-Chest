/** Transpose une position de favori sans la dénaturer : la forme glisse, les cordes à vide s'adaptent. */

const OCTAVE = 12;
const LAST_FRET = 17;
/** Écart de cases que la main peut couvrir. */
const HAND_SPAN = 4;

/**
 * Déplace une position de `semitones`, vers le corps ou vers la tête du manche : on garde la plus
 * facile à jouer. `openStrings` : notes à vide ; `chordNotes` et `scaleNotes` : ensembles de notes.
 * Rend `null` si aucune des deux ne tient sur le manche.
 */
export function transposeShape(frets, semitones, { openStrings, chordNotes, scaleNotes }) {
  const bassString = frets.findIndex((fret) => fret >= 0);
  const fitsOpen = (string) => {
    const note = openStrings[string] % OCTAVE;
    return chordNotes.has(note) || (string !== bassString && scaleNotes.has(note));
  };
  const candidates = [semitones, semitones - OCTAVE]
    .filter(Boolean)
    .map((shift) => slideShape(frets, shift, fitsOpen))
    .filter(Boolean);
  const [first, second] = candidates;
  if (!second) return first?.frets ?? null;
  return (second.difficulty < first.difficulty ? second : first).frets;
}

function slideShape(frets, shift, fitsOpen) {
  let muted = 0;
  const moved = [];
  for (const [string, fret] of frets.entries()) {
    if (fret < 0 || (fret === 0 && fitsOpen(string))) {
      moved.push(fret);
    } else if (fret === 0 && shift < 0) {
      moved.push(-1);
      muted++;
    } else {
      const target = fret + shift;
      if (target < 1 || target > LAST_FRET) return null;
      moved.push(target);
    }
  }
  muted += muteFarStrings(frets, moved);
  return { frets: moved, difficulty: rateDifficulty(moved, muted) };
}

const getFretted = (frets) => frets.filter((fret) => fret > 0);

/** Une corde à vide devenue trop éloignée des autres doigts est étouffée. */
function muteFarStrings(frets, moved) {
  const fretted = getFretted(moved);
  const highest = Math.max(...fretted);
  const lowest = Math.min(...fretted);
  if (!fretted.length || highest - lowest <= HAND_SPAN) return 0;
  let muted = 0;
  moved.forEach((fret, string) => {
    const isFar = Math.abs(fret - lowest) > HAND_SPAN && Math.abs(fret - highest) > HAND_SPAN;
    if (frets[string] === 0 && fret > 0 && isFar) {
      moved[string] = -1;
      muted++;
    }
  });
  return muted;
}

function rateDifficulty(frets, muted) {
  const soundingCount = frets.filter((fret) => fret >= 0).length;
  return Math.max(0, ...getFretted(frets)) + 4 * muted + (soundingCount < 3 ? 50 : 0);
}
