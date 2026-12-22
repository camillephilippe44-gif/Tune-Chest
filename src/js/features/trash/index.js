/** Corbeille personnelle : ce qu'on supprime reste 30 jours sur l'appareil. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showTrashScreen } from "./screen.js";
import { captureDeleted, forget } from "./store.js";

exposeToLegacy({
  // Appelé par show() (js/legacy/07-catalogue.js) quand on ouvre l'onglet « pbin ».
  vPbin: showTrashScreen,
  // Appelés par le bandeau « Annuler » (js/legacy/11-beta-admin.js).
  trashCapture: captureDeleted,
  trashForget: forget,
});
