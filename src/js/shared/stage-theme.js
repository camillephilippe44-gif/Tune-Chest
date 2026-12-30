/**
 * Fond clair ou sombre des pleins écrans où l'on joue, le même pour tous (`tc_stage`). Sans choix,
 * ils suivent l'appli. Le bouton (`data-stage-theme` dans les gabarits) est écouté par
 * js/features/stage-theme/ ; le Live a son propre réglage.
 */
import { readSettingText, writeSettingText } from "./storage.js";
import { isDarkShown } from "./theme.js";

const STORAGE_KEY = "tc_stage";
const DARK = "dark";
const LIGHT = "light";

export function isStageDark() {
  const chosen = readSettingText(STORAGE_KEY);
  return [DARK, LIGHT].includes(chosen) ? chosen === DARK : isDarkShown();
}
export const toggleStageTheme = () => writeSettingText(STORAGE_KEY, isStageDark() ? LIGHT : DARK);
export const getStageTheme = (isDark = isStageDark()) => (isDark ? DARK : LIGHT);
