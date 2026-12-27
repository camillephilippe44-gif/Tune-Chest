/** Choix du nombre de colonnes et de la taille du texte. Aucun accès à l'écran. */
const MAX_COLUMNS = 4;
const SMALLEST = 4;
const LARGEST = 90;
const PRECISION = 0.25;
/** Taille en dessous de laquelle les paroles ne se lisent plus. */
const READABLE = 8;
/** Des lignes coupées ne valent le coup que si le texte grandit nettement. */
const CUT_LINE_PENALTY = 0.6;
const CLEARLY_BETTER = 0.3;

/** Plus grande taille qui convient, ou 0 si même la plus petite ne convient pas. */
export function findLargestSize(
  fits,
  smallest = SMALLEST,
  largest = LARGEST,
  precision = PRECISION,
) {
  if (!fits(smallest)) return 0;
  let low = smallest;
  let high = largest;
  while (high - low > precision) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * Essaie de 1 à 4 colonnes. Les lignes restent entières ; on n'en coupe que si le texte serait sinon
 * trop petit pour être lu.
 * `measure(colonnes, lignesEntières)` rend `{ size, cutLines }`, `cutLines` étant la part de lignes
 * coupées (de 0 à 1). Rend `{ columns, size, keepsLines }`.
 */
export function chooseLayout(measure) {
  const whole = findBestColumns(measure, true);
  if (whole.size >= READABLE) return whole;
  const cut = findBestColumns(measure, false);
  return cut.quality > whole.quality + CLEARLY_BETTER ? cut : whole;
}

function findBestColumns(measure, keepsLines) {
  let best = { columns: 1, size: SMALLEST, quality: 0, keepsLines };
  for (let columns = 1; columns <= MAX_COLUMNS; columns++) {
    const { size, cutLines } = measure(columns, keepsLines);
    const quality = size * (1 - CUT_LINE_PENALTY * cutLines);
    if (quality > best.quality + CLEARLY_BETTER) best = { columns, size, quality, keepsLines };
  }
  return best;
}
