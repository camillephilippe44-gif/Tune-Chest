/** Versions et grilles d'un morceau dans les catalogues visibles des autres musiciens. */
import { provide } from "../../bridges/registry.js";
import { openOtherVersions } from "./dialog.js";
import { GRIDS, VERSIONS } from "./kinds.js";

provide({
  // Fiche d'un morceau et grilles, par js/bridges/tune.js et legacy-grids.js
  otherVersions: {
    openVersions: (id) => openOtherVersions(id, VERSIONS),
    openGrids: (id, onAdded) => openOtherVersions(id, GRIDS, onAdded),
  },
});
