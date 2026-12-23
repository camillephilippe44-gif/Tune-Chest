/**
 * Apparence claire ou sombre, et bords de l'écran : zone floutée en haut d'un iPad, encoche d'un
 * téléphone couché (css/page.css). Chargé dans l'en-tête de la page, avant le premier dessin, pour
 * que rien ne bouge ni ne clignote à l'ouverture.
 */
import { applyTheme } from "../../shared/theme.js";

const RESIZE_DELAY_MS = 60;
const ROTATION_DELAY_MS = 250;

const root = document.documentElement;
let probe = null;

/** L'iPad se présente parfois comme un Mac, mais un Mac n'a pas d'écran tactile. */
function isInstalledOnIpad() {
  const isTouchMac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  return Boolean(navigator.standalone) && (/iPad/.test(navigator.userAgent) || isTouchMac);
}

/** Élément invisible dont les marges ont la largeur de l'encoche. */
function createProbe() {
  const element = document.createElement("div");
  element.className = "screen-edges-probe";
  document.body.append(element);
  return element;
}

function checkSides() {
  probe ??= createProbe();
  const { paddingLeft, paddingRight } = getComputedStyle(probe);
  root.classList.toggle("sa", parseFloat(paddingLeft) > 0 || parseFloat(paddingRight) > 0);
}

applyTheme();
root.classList.toggle("ipad", isInstalledOnIpad());
addEventListener("DOMContentLoaded", checkSides);
addEventListener("resize", () => setTimeout(checkSides, RESIZE_DELAY_MS));
addEventListener("orientationchange", () => setTimeout(checkSides, ROTATION_DELAY_MS));
