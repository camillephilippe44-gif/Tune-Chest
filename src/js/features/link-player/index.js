/** Lecteur de liens, posé en bas de l'écran : il reste en place quand on change de page. */
import { provide } from "../../bridges/registry.js";
import { bindListenButton, closePlayer, openLink, pausePlayer, togglePlayer } from "./player.js";

provide({
  // Appelés par les ponts (js/shared/) : liens des chansons et des sets du groupe.
  openLink,
  bindListenButton,
  // Le lecteur du dictaphone (js/features/recorder/) prend sa place au même endroit.
  closeLinkPlayer: closePlayer,
  pauseLinkPlayer: pausePlayer,
  toggleLinkPlayer: togglePlayer,
});
