/** Corbeille personnelle : ce qu'on supprime reste 30 jours sur l'appareil. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showTrashScreen } from "./screen.js";
import { captureDeleted, forget } from "./store.js";

exposeToLegacy({
  // Appelé par js/shared/legacy-screens.js quand on ouvre l'onglet « pbin ».
  vPbin: showTrashScreen,
  // Pour le bandeau « Annuler », par le pont js/shared/legacy-trash.js.
  Trash: { captureDeleted, forget },
});
