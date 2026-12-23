/** Répertoires (Répertoire → 🗂) : les suites et les morceaux d'une session, d'un groupe, d'un bal… */
import { provide } from "../../bridges/registry.js";
import { listRepertoires } from "../../shared/repertoires.js";
import { openManager } from "./manager.js";
import { showRepertoires } from "./screen.js";

provide({
  // Appelé par js/bridges/screens.js quand on ouvre l'onglet « rep ».
  showRepertoiresScreen: showRepertoires,
  // Onglet Suites, par js/bridges/sets.js
  openRepertoireManager: openManager,
  // Répertoire de groupe reçu par un lien (js/features/exchange/)
});
