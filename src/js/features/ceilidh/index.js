/** Programmes de céilí (espace Groupe → 💃) : des figures à remplir avec des mesures qui tombent juste. */
import { provide } from "../../bridges/registry.js";
import { createLauncher } from "./live/launcher.js";
import { listPrograms } from "./model/programs.js";
import { showCeilidhs } from "./screen.js";

provide({
  // Appelé par js/bridges/screens.js quand on ouvre l'onglet « kelly ».
  showCeilidhScreen: showCeilidhs,
  // Onglet Live
  createCeilidhLauncher: createLauncher,
  // Programmes partagés (js/features/shared-documents/), sauvegarde et import
  listCeilidhPrograms: listPrograms,
});
