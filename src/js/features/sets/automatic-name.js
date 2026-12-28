/** Nom d'une suite fait des titres de ses morceaux : « A / B / C ». Il suit ses changements. */
import { cleanSetName } from "../../bridges/common.js";
import { joinTitles } from "./category.js";

const SEPARATOR = " / ";
const sortTitles = (name) => name.split(SEPARATOR).sort().join(SEPARATOR);

/**
 * Vrai si la personne n'a pas choisi le nom. L'ordre des titres ne compte pas : avant la 6.12, le
 * nom gardait l'ancien ordre.
 */
export function hasAutomaticName({ name, ids }) {
  const titles = joinTitles(ids);
  return !name || (Boolean(titles) && sortTitles(cleanSetName(name)) === sortTitles(titles));
}

/** Change les morceaux d'une suite ; un nom choisi par la personne reste. */
export function changeSetTunes(set, ids) {
  const isAutomatic = hasAutomaticName(set);
  set.ids = ids;
  if (isAutomatic) set.name = joinTitles(ids) || set.name;
}
