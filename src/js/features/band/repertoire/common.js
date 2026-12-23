/** Morceaux connus de plusieurs musiciens. Calcul pur, testé par tests/unit/band.test.mjs. */

/**
 * `musicians` : `[{ pseudo, tunes }]` ; `getKey` dit si deux morceaux sont le même.
 * Rend `[{ tune, pseudos }]`, les plus connus d'abord. La version gardée a une partition si possible.
 */
export function findCommonTunes(musicians, minimum, getKey) {
  const found = new Map();
  for (const { pseudo, tunes } of musicians) {
    for (const tune of tunes) {
      const key = getKey(tune);
      if (!key) continue;
      const entry = found.get(key) || { tune, pseudos: [] };
      found.set(key, entry);
      if (!entry.pseudos.includes(pseudo)) entry.pseudos.push(pseudo);
      if (!entry.tune.abc && tune.abc) entry.tune = tune;
    }
  }
  return [...found.values()]
    .filter(({ pseudos }) => pseudos.length >= minimum)
    .sort(
      (a, b) => b.pseudos.length - a.pseudos.length || a.tune.title.localeCompare(b.tune.title),
    );
}
