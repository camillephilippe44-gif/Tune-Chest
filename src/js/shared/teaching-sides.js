/** Les deux côtés de ReelMate Teach. Calcul pur, testé par tests/unit/teaching-sides.test.mjs. */
export const TEACH = "teach";
export const LEARN = "learn";

/**
 * Côtés ouverts à la personne. `isTester` : voit toujours les deux, pour pouvoir les essayer.
 * Un élève sans aucun cours voit le sien, qui lui dit comment être invité.
 */
export function listSides({ canTeach, isTester, hasTaught, hasAttended }) {
  const sides = [];
  if (canTeach || hasTaught) sides.push(TEACH);
  if (hasAttended || isTester || !sides.length) sides.push(LEARN);
  return sides;
}

/** Côté affiché : le dernier choisi, sinon celui où la personne a des cours. */
export function findSide(sides, chosen, { hasTaught, hasAttended }) {
  if (sides.includes(chosen)) return chosen;
  return hasAttended && !hasTaught ? LEARN : sides[0];
}
