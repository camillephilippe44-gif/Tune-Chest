/**
 * Calcule le rythme d'une mesure d'après son nombre de notes : 8 notes font des croches, 4 des
 * noires, 2 des blanches, 1 une ronde ; sinon, le partage le plus courant. Une durée choisie par la
 * personne ne bouge pas. Aucun accès à l'écran. Tout se compte en croches.
 */
const LENGTHS = [0.5, 1, 1.5, 2, 3, 4, 6, 8, 12];
const EIGHTH = 1;
const IMPOSSIBLE = 6;
/** Passer d'une durée à une autre, changer une durée déjà écrite, et le faire loin de la retouche. */
const CONTRAST = 0.1;
const CHANGE = 0.5;
const DISTANCE = 0.05;
const TOLERANCE = 1e-6;

const isSame = (a, b) => Math.abs(a - b) < TOLERANCE;
const compare = (a, b) => Math.abs(Math.log2(a / b));

/**
 * `notes` : `[{ length, isFixed }]` ; `total` : durée de la mesure ; `near` : place de la note
 * retouchée. Rend les durées, ou `null` si rien ne convient.
 */
export function shareBar(notes, total, { isCompound = false, near = null } = {}) {
  const even = total / notes.length;
  const isOpen = notes.every(({ length, isFixed }) => !isFixed && length === EIGHTH);
  const isEven = Number.isInteger(even) && (!isCompound || even === EIGHTH || even % 3 === 0);
  if (isOpen && near == null && isEven && LENGTHS.includes(even)) return notes.map(() => even);

  const rate = isCompound ? rateInThrees : rateInTwos;
  const known = new Map();
  return search(0, 0, null)?.lengths || null;

  /** Meilleure suite à partir de la note `index`, qui commence au temps `start`. */
  function search(index, start, previous) {
    if (index === notes.length) return isSame(start, total) ? { cost: 0, lengths: [] } : null;
    const key = `${index} ${start.toFixed(3)} ${previous}`;
    if (!known.has(key)) known.set(key, findBest(index, start, previous));
    return known.get(key);
  }

  function findBest(index, start, previous) {
    const { length: written, isFixed } = notes[index];
    let best = null;
    for (const length of isFixed ? [written] : LENGTHS) {
      if (start + length > total + TOLERANCE) continue;
      const next = search(index + 1, start + length, length);
      if (!next) continue;
      const own = isFixed ? 0 : rate(length, start) + rateChange(length, written, index);
      const cost = next.cost + own + (previous ? CONTRAST * compare(length, previous) : 0);
      if (!best || cost < best.cost - TOLERANCE)
        best = { cost, lengths: [length, ...next.lengths] };
    }
    return best;
  }

  /** Une croche est peut-être encore provisoire : la changer ne coûte rien. */
  function rateChange(length, written, index) {
    if (isSame(length, written)) return 0;
    // La suite s'ajuste plutôt que ce qui précède.
    const steps = near == null ? 0 : index < near ? 4 * (near - index) : index - near;
    const distance = steps * DISTANCE;
    return distance + (written === EIGHTH ? 0 : CHANGE * compare(length, written));
  }
}

/** Durées pointées et doubles-croches, hors des temps. */
function rateSmall(length, start) {
  const isOnEighth = Number.isInteger(start);
  if (length === 0.5) return isOnEighth ? 1.5 : 0.3;
  if (!isOnEighth) return IMPOSSIBLE;
  return length === 1.5 ? 1 : 0;
}

/** Mesures à 2, 3 ou 4 temps : une note longue commence plutôt sur un temps. */
function rateInTwos(length, start) {
  if (length < 2 || !Number.isInteger(start)) return rateSmall(length, start);
  const beat = start % 4;
  if (length === 2) return [0, 3, 0.25, 3][beat];
  if (length === 3) return [0.5, 1, 0.8, 2.5][beat];
  if (length === 4) return [start ? 0.1 : 0.2, 4, 0.3, 4][beat];
  if (length === 6) return [0.6, 4, 0.8, 4][beat];
  return start ? IMPOSSIBLE : 0;
}

/** Jigs et autres mesures ternaires : tout se range par trois croches. */
function rateInThrees(length, start) {
  if (length < 2 || !Number.isInteger(start)) return rateSmall(length, start);
  const place = start % 3;
  if (length === 2) return [0.1, 1, IMPOSSIBLE][place];
  if (length % 3) return IMPOSSIBLE;
  return place ? IMPOSSIBLE : length === 3 ? 0.6 : 0.2;
}
