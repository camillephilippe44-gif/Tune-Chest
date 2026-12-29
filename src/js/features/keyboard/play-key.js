/**
 * Barre espace : lecture et arrêt, dans toute l'appli. Elle n'appuie jamais sur le bouton qu'on vient
 * de toucher (Entrée le fait) ; dans un texte, elle écrit un espace.
 */
import { isPlaying, stopPlayback } from "../../bridges/common.js";
import { toggleBottomPlayer } from "../../bridges/recorder.js";
import { hasModifier, isWritingSpace } from "../../shared/keyboard.js";

const PLAYING_BUTTON = '.tg[data-pl="1"]';

/** Bouton « ▶ » arrêté par la barre espace : elle le relance ensuite. */
let stoppedButton = null;

const isPlayKey = (event) => event.key === " " && !isWritingSpace(event);

export function watchPlayKey() {
  // Avant tous les écrans : une touche gardée enfoncée ne relance pas la lecture en boucle.
  window.addEventListener(
    "keydown",
    (event) => {
      if (!isPlayKey(event) || !event.repeat) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
  // C'est en relâchant la touche que le navigateur appuie sur le bouton sélectionné.
  window.addEventListener("keyup", (event) => isPlayKey(event) && event.preventDefault(), true);
}

/** Les écrans ont déjà répondu s'ils ont leur propre lecture. Rend `true` si c'est fait ici. */
export function readPlayKey(event) {
  if (!isPlayKey(event) || hasModifier(event)) return false;
  // Sans cela, la page défilerait.
  event.preventDefault();
  if (isPlaying()) {
    stoppedButton = document.querySelector(PLAYING_BUTTON);
    stopPlayback();
    return true;
  }
  const button = stoppedButton;
  stoppedButton = null;
  if (button?.getClientRects().length) {
    button.click();
    return true;
  }
  return toggleBottomPlayer();
}
