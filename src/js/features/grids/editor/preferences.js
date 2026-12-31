/** Ce qui est ouvert dans l'éditeur. L'onglet, les options et la taille du panneau sont retenus. */
import { createWritingMode } from "../../../shared/ink/writing-bar.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";

export const CHORDS = "a";
export const COLORS = "t";
export const DIAGRAMS = "d";
export const BARS = "m";

export const preferences = {
  tab: readSettingText("tc_gtab") || CHORDS,
  isPanelReduced: Boolean(readSettingText("tc_gbmin")),
  areOptionsOpen: Boolean(readSettingText("tc_gopt")),
  /** Copier, coller, effacer… des mesures. */
  areBarToolsOpen: false,
  /** Placement et type de chaque accord de la mesure. */
  areDetailsOpen: false,
  /** On écrit les accords au stylet dans les cases. */
  isHandwriting: false,
  /** Écrire ou découper au stylet, accords du bas repliés ou non. */
  writing: createWritingMode(),
  isKeyOpen: false,
};

export function openTab(tab) {
  preferences.tab = tab;
  writeSettingText("tc_gtab", tab);
  setPanelReduced(false);
}

export function setPanelReduced(isReduced) {
  preferences.isPanelReduced = isReduced;
  writeSettingText("tc_gbmin", isReduced ? "1" : "");
}

export function toggleOptions() {
  preferences.areOptionsOpen = !preferences.areOptionsOpen;
  writeSettingText("tc_gopt", preferences.areOptionsOpen ? "1" : "");
}
