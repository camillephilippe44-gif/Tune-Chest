/**
 * Numéros des mesures écrites, comme les comptent les musiciens : la levée ne compte pas, et la fin
 * d'une mesure coupée par une reprise garde le numéro de son début. Aucun accès à l'écran.
 */
/** Reprise, double barre, 1re ou 2e fin, dans le texte ABC. */
export const SECTION_BAR = /\|\||\|\]|:|\[\|/;
const TOLERANCE = 1e-3;

/**
 * `lengths` : durée de chaque mesure, en rondes ; `full` : durée voulue, 0 si elle est inconnue ;
 * `isAfterEdge(index)` : vrai si une reprise ou une double barre précède la mesure.
 * Rend un numéro par mesure ; la levée a 0.
 */
export function numberBars(lengths, full, isAfterEdge) {
  const isShort = (length) => full > 0 && length < full - TOLERANCE;
  let number = 0;
  let isOpen = false;
  return lengths.map((length, index) => {
    if (index === 0 && lengths.length > 1 && isShort(length)) return 0;
    const isComplement = isOpen && Math.abs(lengths[index - 1] + length - full) < TOLERANCE;
    const isRest = isComplement && isAfterEdge(index);
    isOpen = !isRest && isShort(length);
    if (!isRest) number++;
    return number;
  });
}
