/** Comparaison avec mes morceaux, par titre. */
import { getTunes, normalizeTitle } from "../../../bridges/common.js";

/** Mes morceaux par titre simplifié ; un morceau connu passe avant le même « à apprendre ». */
export function indexOwnTunes() {
  const index = new Map();
  for (const tune of getTunes()) {
    const title = normalizeTitle(tune.title);
    const known = index.get(title);
    if (!known || (known.learn && !tune.learn)) index.set(title, tune);
  }
  return index;
}

export const findOwnTune = (index, { title }) => index.get(normalizeTitle(title));
/** Mon morceau du même titre, sauf s'il est seulement « à apprendre ». */
export function findKnownTune(index, tune) {
  const own = findOwnTune(index, tune);
  return own && !own.learn ? own : undefined;
}
