/** Menu complet, qui monte du bas : espaces, puis tous les onglets de l'espace affiché. */
import { createIcon } from "../../shared/icons/icons.js";
import { isTester } from "../../bridges/roles.js";
import { hasSeveralSpaces, listSpaces } from "./access.js";
import { getShownSpace, state } from "./state.js";
import { listMenu, listShortcuts } from "./tabs.js";
import { addCount, render } from "./templates.js";

const OPEN = "navo";
/** Signe d'ajout écrit devant un nom d'onglet, dessiné comme une icône. */
const PLUS = "＋ ";

const getMenu = () => document.getElementById("nav");
export const isMenuOpen = () => document.body.classList.contains(OPEN);
export const closeMenu = () => document.body.classList.remove(OPEN);

/** `onToggle(isOpen)`, `onTab(id)`, `onSpace(id)`. */
export function mountMenu({ onToggle, onTab, onSpace }) {
  const { content, refs } = render("backdrop");
  refs.backdrop.addEventListener("click", () => onToggle(false));
  document.body.append(content);
  getMenu().addEventListener("click", ({ target }) => {
    const button = target.closest("button");
    if (!button) return;
    if (button.dataset.sp) onSpace(button.dataset.sp);
    else if (button.dataset.t) onTab(button.dataset.t);
    else onToggle(false);
  });
}

export function toggleMenu(isOpen) {
  document.body.classList.toggle(OPEN, isOpen);
}

export function drawMenu(counts) {
  const groups = listMenu(getShownSpace(), isTester());
  getMenu().replaceChildren(
    render("menu-header").content,
    ...(hasSeveralSpaces() ? [createSpaces()] : []),
    ...listShortcuts(getShownSpace()).map(createShortcut),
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

function createShortcut([id, name]) {
  const button = createButton(id, name, 0);
  button.classList.add("is-shortcut");
  return button;
}

function createSpaces() {
  const { content, refs } = render("spaces");
  refs.spaces.append(...listSpaces().map(createSpace));
  return content;
}

function createSpace({ id, icon, name, summary }) {
  const { refs } = render("space");
  refs.button.dataset.sp = id;
  refs.button.dataset.space = id;
  refs.button.classList.toggle("on", state.space === id);
  refs.icon.textContent = icon;
  refs.name.textContent = name;
  refs.summary.textContent = summary;
  return refs.button;
}
