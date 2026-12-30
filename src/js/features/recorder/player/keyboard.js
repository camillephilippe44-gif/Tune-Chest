/** Raccourcis de l'onglet Dictaphone : espace, flèches, A et B. */
import { isPressingButton, isTyping } from "../../../shared/keyboard.js";
import { isRecorderTab } from "../../../shared/recorder-tabs.js";
import { getActiveTab } from "../../../bridges/common.js";
import { getCurrentPlayer } from "./current.js";

const SKIP_SECONDS = 5;

export function mountPlayerShortcuts() {
  document.addEventListener("keydown", (event) => {
    if (!isRecorderTab(getActiveTab()) || isTyping(event) || isPressingButton(event)) return;
    // L'éditeur de partition, ouvert par-dessus, a sa propre lecture.
    if (document.querySelector(".score-editor")) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const player = getCurrentPlayer();
    if (!player) return;
    const actions = {
      " ": () => player.toggle(),
      ArrowLeft: () => player.skip(-SKIP_SECONDS),
      ArrowRight: () => player.skip(SKIP_SECONDS),
      a: () => player.refs.loopStart.click(),
      b: () => player.refs.loopEnd.click(),
    };
    const action = actions[event.key] || actions[event.key.toLowerCase()];
    if (!action) return;
    if (event.key === " ") event.preventDefault();
    action();
  });
}
