/** Raccourcis de l'onglet Dictaphone : espace, flèches, A et B. */
import { isTyping } from "../../../shared/legacy-scores.js";
import { getActiveTab } from "../../../shared/legacy.js";
import { getCurrentPlayer } from "./current.js";

const SKIP_SECONDS = 5;

export function mountPlayerShortcuts() {
  document.addEventListener("keydown", (event) => {
    if (getActiveTab() !== "dic" || isTyping(event)) return;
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
