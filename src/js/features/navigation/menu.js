/** Menu complet, qui monte du bas : les applis de la personne, puis tous les onglets de celle-ci. */
import { createIcon } from "../../shared/icons/icons.js";
import { isTester } from "../../bridges/roles.js";
import { isLearning } from "../../bridges/teaching.js";
import { hasSeveralApps, listApps } from "./access.js";
import { state } from "./state.js";
import { listMenu, listShortcuts } from "./tabs.js";
import { addCount, render } from "./templates.js";

const OPEN = "navo";
/** Signe d'ajout écrit devant un nom d'onglet, dessiné comme une icône. */
const PLUS = "＋ ";

const getMenu = () => document.getElementById("nav");
export const isMenuOpen = () => document.body.classList.contains(OPEN);
export const closeMenu = () => document.body.classList.remove(OPEN);

/** `onToggle(isOpen)`, `onTab(id)`, `onApp(id)`. */
export function mountMenu({ onToggle, onTab, onApp }) {
  const { content, refs } = render("backdrop");
  refs.backdrop.addEventListener("click", () => onToggle(false));
  document.body.append(content);
  getMenu().addEventListener("click", ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    if (button.dataset.sp) onApp(button.dataset.sp);
    else if (button.dataset.t) onTab(button.dataset.t);
    else onToggle(false);
  });
}

export function toggleMenu(isOpen) {
  document.body.classList.toggle(OPEN, isOpen);
}

export function drawMenu(counts) {
  const groups = listMenu(state.space, isTester(), isLearning());
  getMenu().replaceChildren(
    render("menu-header").content,
    ...(hasSeveralApps() ? [createApps()] : []),
    ...createShortcuts(),
    ...groups.flatMap(({ title, tabs }) => [
      createTitle(title),
      ...tabs.map(([id, name]) => createButton(id, name, counts[id])),
    ]),
  );
}

function createTitle(text) {
  const { content, refs } = render("menu-title");
  refs.title.textContent = text;
  return content;
}

function createButton(id, name, count) {
  const { button } = render("menu-button").refs;
  button.dataset.t = id;
  button.classList.toggle("on", state.tab === id);
  if (name.startsWith(PLUS)) button.append(createIcon("plus"), ` ${name.slice(PLUS.length)}`);
  else button.append(name);
  addCount(button, count);
  return button;
}

/** Deux par ligne ; en nombre impair, le premier prend toute la largeur. */
function createShortcuts() {
  const buttons = listShortcuts(state.space).map(([id, name]) => createButton(id, name, 0));
  for (const button of buttons) button.classList.add("is-shortcut");
  buttons[0].classList.toggle("is-wide", buttons.length % 2 === 1);
  return buttons;
}

function createApps() {
  const { content, refs } = render("spaces");
  refs.spaces.append(...listApps().map(createAppButton));
  return content;
}

function createAppButton({ id, icon, name, summary }) {
  const { refs } = render("space");
  refs.button.dataset.sp = id;
  refs.button.dataset.space = id;
  refs.button.classList.toggle("on", state.space === id);
  refs.icon.textContent = icon;
  refs.name.textContent = name;
  refs.summary.textContent = summary;
  return refs.button;
}
