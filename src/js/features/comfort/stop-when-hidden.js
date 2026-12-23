/** Coupe la lecture quand on quitte l'appli : l'iPhone la laisserait sinon continuer, puis se figer. */
import { stopPlayback } from "../../bridges/common.js";

export function stopWhenHidden() {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPlayback();
  });
  window.addEventListener("pagehide", stopPlayback);
}
