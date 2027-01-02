/** Changer la version d'un morceau sans abîmer les figures où il est joué. */
import { readField } from "../../../shared/music/abc-fields.js";
import { getItemTune } from "./items.js";
import { isSuspectOn, listFigures, listPrograms } from "./programs.js";
import { listUnits } from "./units.js";

const BASE_RHYTHMS = { "single reel": "reel", "single jig": "jig" };
const simplify = (rhythm = "") => BASE_RHYTHMS[rhythm] || rhythm;

/** Des airs différents portent le même nom : une version d'un autre rythme n'est pas la bonne. */
export const isVersionOn = (rhythm, { rhythm: own, abc }) =>
  !isSuspectOn(simplify(rhythm), simplify(own || readField(abc, "R").toLowerCase()));

/**
 * Après un changement de partition ; `former` : copie du morceau d'avant. Sa durée suit dans cette
 * figure. Là où les parties ne sont plus les mêmes, leur choix est oublié ; le total reste.
 */
export function followVersion(item, former) {
  const tune = getItemTune(item);
  if (item.m === Number(former.bars)) delete item.m;
  const describe = ({ parts, abc, bars }, { m: tourBars }) =>
    JSON.stringify(listUnits({ bars: tourBars || Number(bars), parts, abc }));
  for (const { items } of listPrograms().flatMap(listFigures)) {
    for (const other of items) {
      const isHere = other.p && getItemTune(other) === tune;
      if (isHere && describe(former, other) !== describe(tune, other)) delete other.p;
    }
  }
}
