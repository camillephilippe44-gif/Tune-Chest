/** Versions d'un même morceau : celle qui s'affiche, et l'ajout d'une version reçue. */
import { provide } from "../../bridges/registry.js";
import { saveData } from "../../bridges/common.js";
import { addVersion, makeFavorite } from "../../shared/music/versions.js";
import { getShownAbc, getShownIndex, showVersion } from "./shown-version.js";

provide({
  // Autres écrans, par js/bridges/tune.js, legacy-scores.js et legacy.js
  versions: {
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
