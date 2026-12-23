/** Versions d'un même morceau : celle qui s'affiche, et l'ajout d'une version reçue. */
import { exposeToLegacy, saveData } from "../../shared/legacy.js";
import { addVersion, makeFavorite } from "../../shared/music/versions.js";
import { getShownAbc, getShownIndex, showVersion } from "./shown-version.js";

exposeToLegacy({
  // Autres écrans, par js/shared/legacy-tune.js, legacy-scores.js et legacy.js
  Versions: {
    addVersion,
    getShownAbc,
    getShownIndex,
    makeFavorite(tune, index) {
      makeFavorite(tune, index);
      showVersion(tune.id, 0);
      saveData();
    },
    showVersion,
  },
});
