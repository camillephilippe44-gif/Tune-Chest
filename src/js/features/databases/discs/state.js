/** Ce que montre l'écran Discographie. */
import { openTab, scrollToTop, stopPlayback } from "../../../bridges/common.js";

const TAB = "disco";
const FROM_SEARCH = "add";

/**
 * `text` : recherche ; `artist` : seulement cet artiste, ou `null` ; `discKey` : disque ouvert, ou
 * `null` ; `origin` : onglet d'où l'on vient, ou `null`.
 */
export const view = { text: "", artist: null, discKey: null, origin: null };

export function openDiscs({ artist, discKey = null, origin = FROM_SEARCH }) {
  Object.assign(view, { text: artist || "", artist, discKey, origin });
  stopPlayback();
  openTab(TAB);
  scrollToTop();
}
export function forgetOrigin() {
  Object.assign(view, { origin: null, artist: null });
}
