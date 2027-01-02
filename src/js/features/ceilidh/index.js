/** Programmes de céilí (espace Groupe → 💃) : des figures à remplir avec des mesures qui tombent juste. */
import { provide } from "../../bridges/registry.js";
import { listPracticeSetlists } from "./practice.js";
import { createLauncher } from "./live/launcher.js";
import { dropTune, isInPrograms, listPrograms } from "./model/programs.js";
import { showCeilidhs } from "./screen.js";
import { showRepertoire, state } from "./state.js";

provide({
  // Appelé par js/bridges/screens.js quand on ouvre l'onglet « kelly ».
  showCeilidhScreen: showCeilidhs,
  // Onglet Live
  createCeilidhLauncher: createLauncher,
  // Onglet Réviser (js/features/band/practice/) et « Reprendre » (js/features/practice/)
  listCeilidhSetlists: listPracticeSetlists,
  // Programmes partagés (js/features/shared-documents/), sauvegarde et import
  listCeilidhPrograms: listPrograms,
  isInCeilidhs: isInPrograms,
  dropFromCeilidhs: dropTune,
  showCeilidhRepertoire({ id }) {
    showRepertoire(`r:${id}`);
    state.showsRepertoire = true;
  },
});
