/** Réglages de tempo de l'écran : tous montrent la même valeur. */
import { getTempo, setTempo } from "../../bridges/common.js";

export function bindTempo(range, label) {
  label.textContent = getTempo();
  range.value = getTempo();
  range.addEventListener("input", () => {
    setTempo(range.value);
    for (const other of document.querySelectorAll("[data-tempo]")) other.value = range.value;
  });
}
