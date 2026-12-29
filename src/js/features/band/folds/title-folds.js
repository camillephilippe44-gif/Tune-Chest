/**
 * Cartes du répertoire repliées : le nom et l'essentiel sur une ligne, les boutons sous « ▾ ».
 * « Tout déplier » est retenu sur cet appareil (`view.rd`).
 */
import { updateView, view } from "../store.js";
import { render } from "../templates.js";

const FOLDED = "is-folded";
export const areUnfolded = () => Boolean(view.rd);
export const setUnfolded = (isUnfolded) => updateView({ rd: isUnfolded ? 1 : 0 });

/** Ajoute « ▾ » au bout de la première ligne de la carte. */
export function makeFoldable(card) {
  const { button } = render("title-fold").refs;
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    foldCard(card, !card.classList.contains(FOLDED));
  });
  (card.querySelector(".tcr") || card).append(button);
  card.classList.add("foldable-title");
  foldCard(card, !areUnfolded());
}

export function foldCard(card, isFolded) {
  card.classList.toggle(FOLDED, isFolded);
  const button = card.querySelector(".title-fold");
  button.textContent = isFolded ? "▾" : "▴";
  button.ariaExpanded = String(!isFolded);
}
