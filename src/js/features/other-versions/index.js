/** Versions et grilles d'un morceau dans les catalogues visibles des autres musiciens. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { openOtherVersions } from "./dialog.js";
import { GRIDS, VERSIONS } from "./kinds.js";

exposeToLegacy({
  // Fiche d'un morceau et grilles, par js/shared/legacy-tune.js et legacy-grids.js
  OtherVersions: {
    openVersions: (id) => openOtherVersions(id, VERSIONS),
    openGrids: (id, onAdded) => openOtherVersions(id, GRIDS, onAdded),
  },
});
