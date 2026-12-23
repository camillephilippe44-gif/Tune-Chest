/** Morceaux du catalogue identiques à une fiche trouvée. */
import { getSignature } from "../../../shared/catalog-tunes.js";
import { parseTune } from "../../../shared/legacy-tune.js";
import { findTune, getTunes } from "../../../shared/legacy.js";

/** Rend une fonction qui trouve le morceau d'une fiche ; à refaire quand le catalogue change. */
export function createOwnedFinder() {
  const owned = new Map(
    getTunes()
      .filter(({ abc }) => abc)
      .map((tune) => [getSignature(tune), tune]),
  );
  return (record) => {
    if (record.tuneId) return findTune(record.tuneId);
    const tune = parseTune(record.abc);
    return tune ? owned.get(getSignature(tune)) : undefined;
  };
}
