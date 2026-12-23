/** Corbeille personnelle : ce qu'on supprime reste 30 jours sur l'appareil. */
import { provide } from "../../bridges/registry.js";
import { showTrashScreen } from "./screen.js";
import { captureDeleted, forget } from "./store.js";

provide({
  // Appelé par js/bridges/screens.js quand on ouvre l'onglet « pbin ».
  showTrashScreen,
  // Pour le bandeau « Annuler » (js/bridges/trash.js).
  trash: { captureDeleted, forget },
});
