/** Tonalités d'un morceau : `tune.key`, et `tune.pk` pour les parties qui en changent. */
export function listPartKeys({ key, pk: partKeys = [], parts }) {
  const count = Number(parts) || 0;
  if (count < 2 || !partKeys.some(Boolean)) return [key];
  return Array.from({ length: count }, (_, part) => (part && partKeys[part]) || key);
}
/** « D maj / G maj ». */
export const getKeyLabel = (tune) =>
  [...new Set(listPartKeys(tune).filter(Boolean))].join(" / ") || tune.key || "?";
