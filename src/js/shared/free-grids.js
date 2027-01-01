/**
 * Grilles libres d'un morceau : `tune.zg` (la préférée), puis `tune.zgo` (les autres). `tune.zgf` :
 * l'étoile est sur une grille libre, et non sur une grille en mesures. Calcul pur.
 */
const isWritten = (sheet) => Boolean(sheet?.e?.length);

/** Toutes, même celle qu'on vient d'ouvrir et qui est encore vide. */
export const listFreeGrids = (tune) => [tune?.zg, ...(tune?.zgo || [])].filter(Boolean);
export const hasFreeGrid = (tune) => listFreeGrids(tune).some(isWritten);

export function setFreeGrids(tune, [favorite, ...others]) {
  if (favorite) tune.zg = favorite;
  else delete tune.zg;
  if (others.length) tune.zgo = others;
  else delete tune.zgo;
  if (!favorite) delete tune.zgf;
}

/** Sans grille en mesures, l'étoile est forcément sur une grille libre. */
export const isFreeGridFavorite = (tune) =>
  hasFreeGrid(tune) && Boolean(tune.zgf || !tune.grid?.m?.length);

export function setFreeGridFavorite(tune, isFree) {
  if (isFree) tune.zgf = 1;
  else delete tune.zgf;
}

/** Une feuille vide n'est pas gardée. */
export const removeEmptyFreeGrids = (tune) =>
  setFreeGrids(tune, listFreeGrids(tune).filter(isWritten));

/** Ajoute une feuille vide ; rend son numéro. */
export function addFreeGrid(tune) {
  removeEmptyFreeGrids(tune);
  const sheets = listFreeGrids(tune);
  setFreeGrids(tune, [...sheets, { e: [] }]);
  return sheets.length;
}
