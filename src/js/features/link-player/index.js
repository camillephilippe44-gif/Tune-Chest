/** Lecteur de liens, posé en bas de l'écran : il reste en place quand on change de page. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { closePlayer, openLink } from "./player.js";

exposeToLegacy({
  // Appelés par les ponts (js/shared/) : liens des chansons et des sets du groupe.
  openLink,
  // Le lecteur du dictaphone (js/features/recorder/) prend sa place au même endroit.
  zPlOff: closePlayer,
});
