/** Cherche la plus grande taille de texte avec laquelle tout tient à l'écran. */
const SMALLEST = 12;
const SMALLEST_LIMIT = 14;
/** Largeur d'une mesure, en nombre de fois la taille du texte. */
const BAR_WIDTH = 4.2;

const isOverflowing = ({ scrollWidth, clientWidth, scrollHeight, clientHeight }) =>
  scrollHeight > clientHeight + 1 || scrollWidth > clientWidth + 1;

/** `create(textSize)` rend les éléments à afficher. */
export function fitToScreen(body, barsPerLine, create) {
  const show = (textSize) => body.replaceChildren(...create(textSize));
  const width = body.clientWidth || innerWidth;
  let low = SMALLEST;
  let high = Math.max(SMALLEST_LIMIT, Math.round(width / (barsPerLine * BAR_WIDTH)));
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    show(middle);
    if (isOverflowing(body)) high = middle - 1;
    else low = middle;
  }
  show(low);
}
