/** Versions d'un même morceau : celle qui s'affiche, et l'ajout d'une version reçue. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { normalizeAbc } from "../../shared/music/abc-text.js";
import { addVersion } from "../../shared/music/versions.js";
import { getShownAbc, getShownIndex, showVersion } from "./shown-version.js";

exposeToLegacy({
  // Autres écrans, par js/shared/legacy-tune.js, legacy-scores.js et legacy.js
  Versions: { addVersion, getShownAbc, getShownIndex, showVersion },
  // Versions des autres musiciens (js/legacy/09, 11 et 12)
  vNorm: normalizeAbc,
});
