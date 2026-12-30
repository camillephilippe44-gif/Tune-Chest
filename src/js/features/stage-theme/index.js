/**
 * Bouton ☀️ / 🌙 des pleins écrans où l'on joue. Tant que l'un d'eux est ouvert, toute la page prend
 * ses couleurs ; l'appli retrouve les siennes à la fermeture. Les partitions restent noires sur blanc.
 */
import { getStageTheme, toggleStageTheme } from "../../shared/stage-theme.js";
import { applyTheme } from "../../shared/theme.js";

const BUTTON = "[data-stage-theme]";
const LIVE = ".live";
const DARK_LIVE = "lydk";

function update() {
  const live = document.querySelector(LIVE);
  if (live) show(getStageTheme(live.classList.contains(DARK_LIVE)));
  else if (document.querySelector(BUTTON)) show(getStageTheme());
  else applyTheme();
}

/** Une valeur déjà posée n'est pas réécrite : la page serait recalculée pour rien. */
function show(theme) {
  const { dataset } = document.documentElement;
  if (dataset.theme !== theme) dataset.theme = theme;
}

/** À la descente : une fenêtre peut arrêter le clic, et doit trouver le choix déjà changé. */
function readClick({ target }) {
  if (target.closest?.(BUTTON)) {
    toggleStageTheme();
    update();
  } else if (target.closest?.(LIVE)) {
    // Le Live change lui-même ses couleurs : on le suit.
    setTimeout(update);
  }
}

document.addEventListener("click", readClick, true);
new MutationObserver(update).observe(document.body, { childList: true });
