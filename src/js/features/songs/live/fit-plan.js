/**
 * Recherche de la mise en page la plus lisible d'un titre du Live. Calcul pur : `fits(layout)` dit
 * si l'essai tient à l'écran. `content` : `{ width, widest, widestSmall, hasGrids,
 * hasScores }` ; `widest`, largeur de la plus longue ligne de paroles pour un pixel de taille, 0 sans
 * paroles ; `widestSmall`, la même en petits caractères, plus espacés.
 */
const SIZE = { smallest: 8, largest: 60 };
const STEPS = 7;
const COLUMN_GAP = 28;
const MOST_COLUMNS = 3;
/** Largeur d'une colonne, au moins : une ligne de quatre mesures est plus large qu'un vers. */
const NARROWEST = { lyrics: 150, music: 240 };
const LINE_MARGIN = 0.98;
const SMALL_LETTERS = 16;
/** Une mesure ne gagne plus à grandir en hauteur seulement : largeur de la page / taille. */
const GRID_WIDTH = 15;
const SCORE_WIDTH = 18;
const NOTES_SIZE = 24;
/** Un vers n'est coupé que si, entier, il serait plus petit que cela ; il doit y gagner nettement. */
const READABLE = 14;
const WRAPPED = { largest: 18, value: 0.75 };
const BETTER = 1.05;

export const getColumnWidth = (width, columns) => (width - COLUMN_GAP * (columns - 1)) / columns;

export function listColumnCounts({ width, hasGrids, hasScores }) {
  const narrowest = hasGrids || hasScores ? NARROWEST.music : NARROWEST.lyrics;
  const counts = Array.from({ length: MOST_COLUMNS }, (_, index) => index + 1);
  return counts.filter((count) => count === 1 || getColumnWidth(width, count) >= narrowest);
}

function findLineSize(column, widest, widestSmall = widest) {
  const size = (column / widest) * LINE_MARGIN;
  return size > SMALL_LETTERS ? size : Math.min(size, (column / widestSmall) * LINE_MARGIN);
}

/** Au-delà de ces tailles, la largeur empêche de grandir. */
function listLimits({ width, widest, widestSmall, hasGrids, hasScores }, { columns, isWrapped }) {
  const column = getColumnWidth(width, columns);
  const limits = [
    widest && !isWrapped && findLineSize(column, widest, widestSmall),
    widest && isWrapped && WRAPPED.largest,
    hasGrids && column / GRID_WIDTH,
    hasScores && column / SCORE_WIDTH,
  ].filter(Boolean);
  return limits.length ? limits : [NOTES_SIZE];
}

/** Rend `{ size, lyricsSize, columns, isWrapped }`, ou `null` si rien ne tient. */
export function chooseLayout(content, columnCounts, fits) {
  let best = null;
  for (const columns of columnCounts) tryWay({ columns, isWrapped: false });
  if (content.widest && !(best?.value >= READABLE)) {
    for (const columns of columnCounts) tryWay({ columns, isWrapped: true });
  }
  return best?.layout || null;

  function tryWay(way) {
    const limits = listLimits(content, way);
    const largest = Math.min(SIZE.largest, Math.max(...limits));
    const create = (size) => ({
      ...way,
      size,
      lyricsSize: content.widest && !way.isWrapped ? Math.min(size, limits[0]) : size,
    });
    const size = findLargest(largest, (tried) => fits(create(tried)));
    if (!size) return;
    // La partie la plus petite décide : c'est elle qu'on aura du mal à lire.
    const value = Math.min(size, ...limits) * (way.isWrapped ? WRAPPED.value : 1);
    if (!best || value > best.value * BETTER) best = { value, layout: create(size) };
  }
}

function findLargest(largest, fits) {
  if (fits(largest)) return largest;
  if (largest <= SIZE.smallest || !fits(SIZE.smallest)) return 0;
  let [low, high] = [SIZE.smallest, largest];
  for (let step = 0; step < STEPS; step++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}
