/** Barre du bas. */
import { createIcon } from "../../shared/icons/icons.js";
import { isTester } from "../../bridges/roles.js";
import { getShownSpace, state } from "./state.js";
import { listBar } from "./tabs.js";
import { addCount, render } from "./templates.js";

/** Au-delà, la ligne glisse du doigt sur un téléphone. */
const MOST_WITHOUT_SLIDING = 7;

const { content, refs } = render("bar");
/** Onglet marqué au dernier dessin. */
let shownTab = null;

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
  refs.buttons.classList.toggle("is-sliding", buttons.length > MOST_WITHOUT_SLIDING);
  refs.buttons.replaceChildren(...buttons.map((button) => createButton(button, counts)));
  const selected = buttons.find(({ isSelected }) => isSelected)?.id;
  if (selected !== shownTab) showSelected();
  shownTab = selected;
}

/** Un onglet ouvert d'ailleurs peut être hors de l'écran : la ligne glisse jusqu'à lui. */
function showSelected() {
  const button = refs.buttons.querySelector(".on");
  if (!button) return;
  const { left, right } = button.getBoundingClientRect();
  const area = refs.buttons.getBoundingClientRect();
  const lastVisible = area.right - button.offsetWidth;
  const isMenu = button === refs.buttons.lastElementChild;
  if (left < area.left) refs.buttons.scrollLeft -= area.left - left;
  else if (right > lastVisible && !isMenu) refs.buttons.scrollLeft += right - lastVisible;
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
