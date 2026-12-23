/** Cherche un morceau dans les catalogues des autres musiciens : versions ou grilles. */

/** Les grilles faites ou revues à la main passent devant. */
const ORIGIN_RANKS = { man: 0, mod: 1, val: 2, auto: 3 };

/** `[{ userId, pseudo, name, tune }]`, une ligne par partition. */
export const listVersions = (catalogs, isWanted) =>
  catalogs.flatMap(({ tunes, ...musician }) =>
    tunes
      .filter((tune) => isWanted(tune) && tune.abc)
      .map((tune) => ({ ...describe(musician), tune })),
  );

/** `listFilledGrids(tune)` rend les grilles remplies d'un morceau ; `number` : 1, 2… */
export const listGridVersions = (catalogs, isWanted, listFilledGrids) =>
  catalogs.flatMap(({ tunes, ...musician }) =>
    tunes.filter(isWanted).flatMap((tune) =>
      listFilledGrids(tune).map((grid, index) => ({
        ...describe(musician),
        tune,
        grid,
        number: index + 1,
      })),
    ),
  );

const describe = ({ userId, pseudo, name }) => ({ userId, pseudo, name });

/** Garde la première ligne de chaque contenu identique. */
export function removeDuplicates(items, getKey) {
  const keys = new Set();
  return items.filter((item) => {
    const key = getKey(item);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

/** Ce que la personne n'a pas encore d'abord, puis l'origine de la grille, puis le nom. */
export function sortItems(items, { isOwned, getOrigin = () => "man" }) {
  const rank = (item) => ORIGIN_RANKS[getOrigin(item)];
  return [...items].sort(
    (a, b) =>
      Number(isOwned(a)) - Number(isOwned(b)) || rank(a) - rank(b) || a.name.localeCompare(b.name),
  );
}
