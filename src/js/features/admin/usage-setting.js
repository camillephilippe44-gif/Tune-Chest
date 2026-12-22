/** Ligne « Statistiques d'utilisation » des réglages : un toucher les active ou les coupe. */
import { isUsageShared, shareUsage } from "./usage.js";

export function mountUsageSetting() {
  document.getElementById("stopt").addEventListener("click", () => {
    shareUsage(!isUsageShared());
    showState();
  });
  showState();
}

function showState() {
  document.getElementById("stoptl").textContent = isUsageShared()
    ? "Activées : écrans utilisés, version, type d’appareil"
    : "Désactivées : rien n’est envoyé";
}
