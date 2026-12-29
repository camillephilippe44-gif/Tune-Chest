/**
 * Hauteur des lettres A, A′, B… devant leurs lignes : `grid.pl`, `{ groupe: demi-lignes }`. Rien :
 * centrée ; 0 : face à la première ligne ; 1 : entre les deux premières… Calcul pur.
 */
const getCenter = (rowCount) => rowCount - 1;
const getLowest = (rowCount) => getCenter(rowCount) * 2;

export function getPartPosition({ pl: places }, group, rowCount) {
  const place = places?.[group];
  return Number.isInteger(place) ? Math.min(place, getLowest(rowCount)) : getCenter(rowCount);
}

export function canMovePart(grid, { group, rowCount }, step) {
  const position = getPartPosition(grid, group, rowCount) + step;
  if (position < 0) return false;
  return position <= getLowest(rowCount);
}

/** `step` : -1 pour monter d'une demi-ligne, 1 pour descendre. Centrée, sa hauteur n'est pas notée. */
export function movePart(grid, { group, rowCount }, step) {
  if (!canMovePart(grid, { group, rowCount }, step)) return;
  const position = getPartPosition(grid, group, rowCount) + step;
  const places = { ...grid.pl, [group]: position };
  if (position === getCenter(rowCount)) delete places[group];
  if (Object.keys(places).length) grid.pl = places;
  else delete grid.pl;
}
