/** Place des notes copiées `{ start, end }`, suivie quand le texte change. Aucun accès à l'écran. */

/**
 * Rend la place des mêmes notes dans le texte `after`, ou `null` si elles ont été changées ou
 * supprimées.
 */
export function followRange(range, before, after) {
  if (!range || before === after) return range;
  const { start, oldEnd, newEnd } = findChange(before, after);
  if (range.end <= start) return range;
  if (range.start >= oldEnd) return moveRange(range, newEnd - oldEnd);
  // Plusieurs endroits changés autour des notes : elles sont cherchées dans le nouveau texte.
  const text = before.slice(range.start, range.end);
  if (!isOnce(before, text) || !isOnce(after, text)) return null;
  return moveRange(range, after.indexOf(text) - range.start);
}
const isOnce = (abc, text) => abc.includes(text) && abc.indexOf(text) === abc.lastIndexOf(text);
const moveRange = (range, distance) => ({
  ...range,
  start: range.start + distance,
  end: range.end + distance,
});

/** Partie changée : de `start` à `oldEnd` dans l'ancien texte, à `newEnd` dans le nouveau. */
function findChange(before, after) {
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  while (start < shortest && before[start] === after[start]) start++;
  let same = 0;
  while (
    same < shortest - start &&
    before[before.length - 1 - same] === after[after.length - 1 - same]
  ) {
    same++;
  }
  return { start, oldEnd: before.length - same, newEnd: after.length - same };
}
