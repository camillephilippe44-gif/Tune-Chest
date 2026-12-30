/**
 * Taille du texte qui garde les lignes des paroles comme elles ont été écrites : la plus grande où
 * aucune ligne n'est coupée. La mise en page est mesurée à l'écran.
 */
const FITTING = "is-fitting-lines";
/** Des lignes restent trop longues à la plus petite taille : leur suite est alors décalée. */
const TOO_LONG = "has-long-lines";
/** La largeur ne suit pas tout à fait la taille : on ajuste en quelques essais. */
const MAX_TRIES = 4;
const PRECISION = 0.25;

function getInnerWidth(holder) {
  const { paddingLeft, paddingRight } = getComputedStyle(holder);
  return holder.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
}

/**
 * `lines` : éléments d'une ligne chacun ; `setSize` applique une taille, en pixels.
 * Rend la taille retenue.
 */
export function fitLines(holder, lines, { largest, smallest, setSize }) {
  // Un pixel de marge : les largeurs lues sont arrondies.
  const available = getInnerWidth(holder) - 1;
  let size = largest;
  setSize(size);
  if (!lines.length || available <= 0) return size;
  holder.classList.remove(TOO_LONG);
  holder.classList.add(FITTING);
  const measure = () => Math.max(...lines.map(({ offsetWidth }) => offsetWidth));
  let widest = measure();
  for (let tries = 0; widest > available && size > smallest && tries < MAX_TRIES; tries++) {
    const wanted = Math.floor((size * available) / widest / PRECISION) * PRECISION;
    size = Math.max(smallest, Math.min(wanted, size - PRECISION));
    setSize(size);
    widest = measure();
  }
  holder.classList.remove(FITTING);
  holder.classList.toggle(TOO_LONG, widest > available);
  return size;
}

/** Largeur de la plus longue ligne, pour un pixel de taille ; en petit, les lettres s'espacent. */
export function measureLines(holder, lines, { size, setSize }) {
  if (!lines.length) return 0;
  holder.classList.remove(TOO_LONG);
  holder.classList.add(FITTING);
  setSize(size);
  const widest = Math.max(...lines.map(({ offsetWidth }) => offsetWidth + 1));
  holder.classList.remove(FITTING);
  return widest / size;
}

/** Lignes chantées et lignes d'accords de paroles affichées (lyrics-view.js). */
export const listFittedLines = (holder) => [
  ...holder.querySelectorAll(".lyrics-line, .lyrics-chords"),
];
