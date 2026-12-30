/** Barre du bas. */
import { createIcon } from "../../shared/icons/icons.js";
import { isTester } from "../../bridges/roles.js";
import { isLearning } from "../../bridges/teaching.js";
import { isChoiceOpen, toggleBarChoice } from "./bar-choice.js";
import { state } from "./state.js";
import { listBar } from "./bars.js";
import { addCount, render } from "./templates.js";

const { content, refs } = render("bar");
let shownButtons = [];

/** `onSelect(id)` : identifiant d'onglet, ou `comm`, `more` ; un bouton à choix ouvre son menu. */
export function mountBottomBar(onSelect) {
  refs.bar.addEventListener("click", ({ target }) => {
    const button = target.closest("[data-tb]");
    if (!button) return;
    const entry = shownButtons.find(({ id }) => id === button.dataset.tb);
    if (entry.tabs) toggleBarChoice(refs.bar, { ...entry, selectedTab: state.tab }, onSelect);
    else onSelect(entry.id);
  });
  document.body.append(content);
}

export function drawBottomBar(counts, isMenuOpen) {
  const buttons = listBar({
    space: state.space,
    isTester: isTester(),
    isLearner: isLearning(),
    tab: state.tab,
    isMenuOpen,
  });
  shownButtons = buttons;
  const main = buttons.findIndex(({ isMain }) => isMain);
  const elements = buttons.map((button) => createButton(button, counts));
  refs.bar.classList.toggle("has-center", main >= 0);
  if (main < 0) refs.bar.replaceChildren(...elements);
  else {
    const [before, after] = [elements.slice(0, main), elements.slice(main + 1)];
    refs.bar.replaceChildren(createSide(before), elements[main], createSide(after));
  }
}

/** Les deux côtés ont la même largeur : le bouton rond reste au milieu de l'écran. */
function createSide(elements) {
  const { side } = render("bar-side").refs;
  side.append(...elements);
  return side;
}

function createButton({ id, label, icon, tabs, isMain, isSelected }, counts) {
  const { button, label: name } = render(isMain ? "main-button" : "bar-button").refs;
  button.dataset.tb = id;
  button.classList.toggle("on", isSelected);
  name.textContent = label;
  if (icon) button.prepend(createIcon(icon));
  if (tabs) {
    button.classList.add("has-choice");
    button.setAttribute("aria-expanded", String(isChoiceOpen(id)));
  }
  addCount(button, id === "comm" ? counts.inb : 0);
  return button;
}
