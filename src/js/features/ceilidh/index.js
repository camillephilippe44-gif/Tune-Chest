/** Programmes de céilí (espace Groupe → 💃) : des figures à remplir avec des mesures qui tombent juste. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { listPrograms } from "./model/programs.js";
import { showCeilidhs } from "./screen.js";

exposeToLegacy({
  // Appelé par js/shared/legacy-screens.js quand on ouvre l'onglet « kelly ».
  vCéilí: showCeilidhs,
  // Programmes partagés (js/legacy/12-comptes-communaute.js), sauvegarde et import
  KS: listPrograms,
});
