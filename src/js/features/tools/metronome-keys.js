/** Clavier de l'ordinateur sur l'écran du métronome. */
import { getActiveTab } from "../../bridges/common.js";
import { findTopWindow, hasModifier, isPressingButton, isTyping } from "../../shared/keyboard.js";

/** Touche → bouton de l'écran (tools.html). */
const BUTTONS = {
  " ": "start",
  ArrowUp: "faster",
  ArrowDown: "slower",
  t: "tap",
};

export function mountMetronomeKeys() {
  document.addEventListener("keydown", (event) => {
    if (getActiveTab() !== "met" || hasModifier(event) || findTopWindow()) return;
    if (isTyping(event) || isPressingButton(event)) return;
    const name = BUTTONS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    const button = name && document.querySelector(`.metronome [data-ref="${name}"]`);
    if (!button) return;
    event.preventDefault();
    button.click();
  });
}
