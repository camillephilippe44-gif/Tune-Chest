/** Notes posées qui attendent d'entrer dans la partition. Aucun accès à l'écran. */

/** Écart entre deux portées, pour ranger leurs notes dans l'ordre de lecture. */
const NEXT_STAFF = 1e6;
const TRIPLET_COUNT = 3;

export const getOrder = ({ line, x }) => line * NEXT_STAFF + x;

/**
 * Notes posées, dans l'ordre de lecture. `posed` garde la note d'origine ; `triplet` : sa place dans
 * un triolet complet, 0 à 2.
 */
export function toItems(pending) {
  const placed = [...pending].sort((a, b) => getOrder(a) - getOrder(b));
  return placed.map((posed, index) => {
    const { pitch, accidental, length, isRest, isFree, ornaments } = posed;
    const triplet = getTripletPlace(placed, index);
    return {
      ...{ posed, x: getOrder(posed), pitch, accidental, length, isRest, isFree, ornaments },
      ...(triplet != null && { triplet }),
    };
  });
}

/** Rien si le triolet n'est pas complet, ou si une autre note s'y est glissée. */
function getTripletPlace(placed, index) {
  const { group } = placed[index];
  if (!group) return null;
  const first = placed.findIndex((note) => note.group === group);
  const own = placed.slice(first, first + TRIPLET_COUNT);
  const isWhole = own.length === TRIPLET_COUNT && own.every((note) => note.group === group);
  return isWhole ? index - first : null;
}

export const isTripletFull = (pending, group) =>
  pending.filter((note) => note.group === group).length >= TRIPLET_COUNT;
