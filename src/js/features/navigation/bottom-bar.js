/** Barre du bas. */
import { createIcon } from "../../shared/icons/icons.js";
import { isTester } from "../../bridges/roles.js";
import { getShownSpace, state } from "./state.js";
import { listBar } from "./tabs.js";
import { addCount, render } from "./templates.js";

/** Au-delà, la barre passe sur deux lignes sur un téléphone. */
const MOST_ON_ONE_ROW = 7;

const { content, refs } = render("bar");

/** `onSelect(id)` : identifiant d'onglet, ou `tools`, `comm`, `more`. */
export function mountBottomBar(onSelect) {
  refs.bar.addEventListener("click", ({ target }) => {
    const button = target.closest("[data-tb]");
    if (button) onSelect(button.dataset.tb);
  });
  document.body.append(content);
}

export function drawBottomBar(counts, isMenuOpen) {
  const buttons = listBar({
    space: getShownSpace(),
    isTester: isTester(),
    tab: state.tab,
    isMenuOpen,
  });
  refs.bar.classList.toggle("has-two-rows", buttons.length > MOST_ON_ONE_ROW);
  refs.bar.replaceChildren(...buttons.map((button) => createButton(button, counts)));
}

function createButton({ id, label, icon, isMain, isSelected }, counts) {
  const { button, label: name } = render(isMain ? "main-button" : "bar-button").refs;
  button.dataset.tb = id;
  button.classList.toggle("on", isSelected);
  name.textContent = label;
  if (icon) button.prepend(createIcon(icon));
  addCount(button, id === "comm" ? counts.inb : counts[id]);
  return button;
}
