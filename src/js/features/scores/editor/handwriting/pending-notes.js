/** Notes et barres posées qui attendent d'entrer dans la partition. Aucun accès à l'écran. */

/** Écart entre deux portées, pour ranger leurs notes dans l'ordre de lecture. */
const NEXT_STAFF = 1e6;
const TRIPLET_COUNT = 3;

export const getOrder = ({ line, x }) => line * NEXT_STAFF + x;

/** `pending` : notes posées, `{ kind, line, x, pitch, accidental, length, group }`, en pixels. */
export function toItems(pending) {
  const placed = [...pending].sort((a, b) => getOrder(a) - getOrder(b));
  return placed.map((note, index) => {
    const x = getOrder(note);
    if (note.kind === "bar") return { x, isBar: true };
    const { pitch, accidental, length, kind, isFree } = note;
    const triplet = getTripletPlace(placed, index);
    return {
      x,
      pitch,
      accidental,
      length,
      isFree,
      isRest: kind === "rest",
      ...(triplet != null && { triplet }),
    };
  });
}

/** Place dans le triolet, 0 à 2 ; rien s'il n'est pas complet, ou si une autre note s'y est glissée. */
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

/**
 * Où tombent ces notes parmi celles déjà écrites (`places`, de gauche à droite) : `at`, combien de
 * notes avant ; `isBeforeBar` : une barre suit tout de suite.
 */
export const locate = (items, places) =>
  items.map(({ x, isBar, isFree }) => {
    const before = places.filter((place) => place.x < x);
    return {
      ...{ isBar, isFree },
      at: before.filter((place) => !place.isBar).length,
      isBeforeBar: Boolean(places[before.length]?.isBar),
    };
  });
