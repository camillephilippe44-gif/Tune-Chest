/** Répertoires (Répertoire → 🗂) : les suites et les morceaux d'une session, d'un groupe, d'un bal… */
import { exposeToLegacy } from "../../shared/legacy.js";
import { listRepertoires } from "../../shared/repertoires.js";
import { openManager } from "./manager.js";
import { showRepertoires } from "./screen.js";

exposeToLegacy({
  // Appelé par js/shared/legacy-screens.js quand on ouvre l'onglet « rep ».
  vRep: showRepertoires,
  // Onglet Suites, par js/shared/legacy-sets.js
  openRepertoireManager: openManager,
  // Répertoire de groupe reçu par un lien (js/legacy/03-echanges-ceili.js)
  ctxList: listRepertoires,
});
