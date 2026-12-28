/**
 * Ce qu'un musicien note pour lui seul sur un set du groupe : `mySets[id du set] = { capo, nt, gv }`.
 * `gv` : le musicien dont je regarde la grille ; aussi pour un morceau, sous « set/morceau ».
 * C'est dans son catalogue : les autres membres ne le voient pas, ses autres appareils si.
 */
import { getCatalogue } from "./catalogue.js";

export const LAST_FRET = 11;

export const getMySet = (setId) => getCatalogue().mySets?.[setId] || {};
export const getMyCapo = (setId) => Number(getMySet(setId).capo) || 0;

/** Un champ vide est retiré ; à enregistrer ensuite (`saveData`). */
export function changeMySet(setId, name, value) {
  const catalogue = getCatalogue();
  const mine = { ...getMySet(setId), [name]: value };
  if (!value) delete mine[name];
  const { [setId]: _previous, ...others } = catalogue.mySets || {};
  catalogue.mySets = Object.keys(mine).length ? { ...others, [setId]: mine } : others;
}
