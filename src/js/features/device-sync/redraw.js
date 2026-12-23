/** Redessine l'écran après une synchro, sans interrompre la personne. */
import { refreshCurrentTab, refreshNavigation } from "../../bridges/common.js";
import { isBusy, isWindowOpen } from "../../shared/busy.js";

let isWaiting = false;

export function redrawWhenPossible() {
  if (isBusy()) isWaiting = true;
  else redraw();
}

/** Au prochain toucher, ou au retour dans l'appli. */
export function startDelayedRedraw() {
  document.addEventListener(
    "click",
    () => {
      if (isWaiting && !isWindowOpen()) setTimeout(redrawIfWaiting);
    },
    true,
  );
}
export function redrawIfWaiting() {
  if (isWaiting) redraw();
}

function redraw() {
  isWaiting = false;
  refreshNavigation();
  refreshCurrentTab();
}
