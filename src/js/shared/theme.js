/**
 * Apparence claire ou sombre (couleurs : css/tokens.css). Sans choix, elle suit celle du téléphone.
 * Les partitions restent noires sur blanc dans les deux cas.
 */
const STORAGE_KEY = "tc_theme";
export const AUTOMATIC = "auto";
const THEMES = ["light", "dark"];

/** « auto », « light » ou « dark ». */
export function getTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(stored) ? stored : AUTOMATIC;
  } catch {
    return AUTOMATIC;
  }
}

export function applyTheme() {
  const theme = getTheme();
  if (theme === AUTOMATIC) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

export function setTheme(theme) {
  localStorage.setItem(STORAGE_KEY, theme);
  applyTheme();
}
