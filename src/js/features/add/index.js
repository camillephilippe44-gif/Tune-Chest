/** Onglet « Ajouter un morceau » : recherche dans les bases, création, imports. */
import { provide } from "../../bridges/registry.js";
import { showAddScreen } from "./screen.js";

provide({
  // Appelé par js/bridges/screens.js : onglet « add ».
  showAddScreen,
});
