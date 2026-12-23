/** Grand écran : la liste à gauche, le morceau ouvert à droite. Réglage, ou touche W. */
import { updateCssVariables } from "../../shared/dom.js";
import { findTopWindow, isTypingIn } from "../../shared/keyboard.js";
import { redrawTuneList, toast, translate } from "../../bridges/common.js";
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const KEY = "sessioncat_wide";
const OFF = "0";
const ON = "1";
const LARGE_SCREEN = "(min-width: 1100px)";
const TWO_COLUMNS = "wide";

const isOn = () => readSettingText(KEY) !== OFF;

export function setUpTwoColumns() {
  const root = document.documentElement;
  const checkbox = document.getElementById("widesel");
  const show = () => {
    root.classList.toggle(TWO_COLUMNS, isOn());
    checkbox.checked = isOn();
  };
  const change = (isWanted, detail) => {
    writeSettingText(KEY, isWanted ? ON : OFF);
    show();
    redrawTuneList();
    toast(isWanted ? "🖥 Deux colonnes activées" : "🖥 Une seule colonne", detail);
  };
  const invitation = JSON.stringify(translate("Ouvre un morceau pour l’afficher ici"));
  updateCssVariables(root, { "--wph": invitation });
  show();

  checkbox.addEventListener("change", () => change(checkbox.checked, ""));
  document.addEventListener("keydown", (event) => {
    const hasModifier = event.metaKey || event.ctrlKey || event.altKey;
    if (event.key.toLowerCase() !== "w" || hasModifier) return;
    if (isTypingIn(event.target) || findTopWindow() || !matchMedia(LARGE_SCREEN).matches) return;
    change(!isOn(), "Touche W pour changer");
  });
}
