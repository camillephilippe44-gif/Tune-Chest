/** Recherche de la plus grande taille qui tient à l'écran. Aucun accès à l'écran. */

/** Plus grand entier entre `smallest` et `largest` qui convient ; `smallest` si aucun ne convient. */
export function findLargest(smallest, largest, fits) {
  let low = smallest;
  let high = largest;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Plus grande échelle entre `smallest` et 1 qui convient, à un centième près. */
export function findLargestScale(smallest, fits) {
  if (fits(1)) return 1;
  let low = smallest;
  let high = 1;
  for (let attempt = 0; attempt < 7; attempt++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}
