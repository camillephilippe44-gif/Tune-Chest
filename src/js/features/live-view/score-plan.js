/** Combien de mesures par ligne, et quelle largeur, pour une partition du Live. Calcul pur. */
const USUAL_SIZE = 22;
const SMALLEST_STAFF = 300;
/** Largeur de portée à partir de laquelle tant de mesures tiennent sur une ligne. */
const LAYOUTS = [
  { barsPerLine: 8, from: 1200, largest: 1500 },
  { barsPerLine: 4, from: 480, largest: 1000 },
  { barsPerLine: 2, from: 0, largest: 480 },
];

/**
 * `available` : place en largeur, en pixels. Rend `{ staffwidth, barsPerLine, width }` ; `width`,
 * plus petite que la place quand il faut réduire encore la partition. `mostBars` : pas plus de
 * mesures par ligne.
 */
export function planScore(available, textSize, mostBars = Infinity) {
  const wanted = Math.round((available * USUAL_SIZE) / textSize);
  const { barsPerLine, largest } = LAYOUTS.find(
    ({ barsPerLine: count, from }) => count <= mostBars && wanted >= from,
  );
  const staffwidth = Math.max(SMALLEST_STAFF, Math.min(largest, wanted));
  const width = Math.min(available, Math.round((staffwidth * textSize) / USUAL_SIZE));
  return { staffwidth, barsPerLine, width };
}
