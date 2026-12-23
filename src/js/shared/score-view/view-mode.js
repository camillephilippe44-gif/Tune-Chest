/**
 * Portée ou texte ABC. Le bouton d'une partition choisit pour elle (`data-v`) ; un cadre `data-abcv`
 * choisit pour toutes celles qu'il contient ; sinon, c'est le réglage de la personne.
 */
import { getCatalogue } from "../../services/catalogue.js";
import { createAbcText } from "./abc-text.js";
import { getDrawnScore, rememberAbcText } from "./drawn-scores.js";
import { render } from "./templates.js";

export const ABC = "abc";
export const STAFF = "sc";

/** Choix fait dans les réglages. */
export const getDefaultView = () => getCatalogue().abcView || STAFF;
export const getScoreView = (element) =>
  element.dataset.v || element.closest("[data-abcv]")?.dataset.abcv || getDefaultView();

/** Applique le choix à toutes les partitions d'une zone. */
export function applyScoreViews(root) {
  root.querySelectorAll(".abcvE").forEach(applyScoreView);
}

export function applyScoreView(element) {
  const drawn = getDrawnScore(element);
  if (!drawn?.visual) return;
  const isText = getScoreView(element) === ABC;
  if (isText && !element.querySelector(":scope > .abctv")) {
    const text = createAbcText(drawn.visual, drawn.abc);
    rememberAbcText(drawn.visual, text);
    element.append(text);
  }
  element.classList.toggle("abcon", isText);
  updateSwitch(element, isText);
}

function updateSwitch(element, isText) {
  let button = element.querySelector(":scope > .abcsw");
  if (element.closest("[data-abcv]")) {
    button?.remove();
    return;
  }
  if (!button) {
    button = createSwitch(element);
    if (getComputedStyle(element).position === "static") element.classList.add("has-abc-switch");
    element.append(button);
  }
  button.textContent = isText ? "♫\uFE0E" : "ABC";
  button.title = isText ? "Afficher la partition" : "Afficher en ABC";
}

function createSwitch(element) {
  const button = render("switch").content.firstElementChild;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    element.dataset.v = getScoreView(element) === ABC ? STAFF : ABC;
    applyScoreView(element);
  });
  return button;
}
