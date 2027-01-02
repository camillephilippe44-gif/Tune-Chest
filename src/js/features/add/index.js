/** Onglet « Ajouter un morceau » : recherche dans les bases, création, imports. */
import { provide } from "../../bridges/registry.js";
import { writeNewTune } from "./new-tune-dialog.js";
import { showAddScreen } from "./screen.js";

provide({
  // Appelé par js/bridges/screens.js : onglet « add ».
  showAddScreen,
  // Titre sans partition d'un programme de céilí (js/features/ceilidh/missing/one.js)
  writeNewTune,
});
