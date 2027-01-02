/** Durée d'un morceau d'après toutes ses partitions : celle que le plus de versions ont en commun. */
import { countPartsAndBars } from "./measure-tune.js";

/**
 * Rend `{ bars, parts, index, count, total }`, ou `null` si aucune partition n'est lisible. `index` :
 * première version de cette durée ; `count` : combien l'ont, sur `total`. À égalité, la durée de la
 * version qui vient en premier est gardée.
 */
export function findUsualLength(scores) {
  const sizes = scores
    .map((abc, index) => ({ index, ...countPartsAndBars(abc) }))
    .filter(({ bars }) => bars > 0);
  const largest = findLargestGroup(sizes, "bars");
  if (!largest) return null;
  const [{ index, bars }] = largest;
  const [{ parts }] = findLargestGroup(largest, "parts");
  return { bars, parts, index, count: largest.length, total: sizes.length };
}

/** Le plus grand groupe d'éléments qui ont la même valeur ; le premier trouvé à égalité. */
function findLargestGroup(items, name) {
  const groups = new Map();
  for (const item of items) groups.set(item[name], [...(groups.get(item[name]) || []), item]);
  return [...groups.values()].reduce(
    (best, group) => (group.length > (best?.length || 0) ? group : best),
    null,
  );
}
