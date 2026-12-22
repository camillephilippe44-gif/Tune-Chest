/** Onglet « Ajouter un morceau » : recherche dans les bases, création, imports. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showAddScreen } from "./screen.js";

exposeToLegacy({
  // Appelé par show() (js/legacy/07-catalogue.js) : onglet « add ».
  vAdd: showAddScreen,
});
