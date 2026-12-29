/**
 * Petit menu au-dessus d'un bouton de la barre du bas (« Organiser », « Outils »). Il reste ouvert
 * quand la navigation est redessinée, par la synchro par exemple.
 */
import { createIcon } from "../../shared/icons/icons.js";
import { updateCssVariables } from "../../shared/dom.js";
import { render } from "./templates.js";

const MARGIN = 8;

/** Identifiant du bouton dont le menu est ouvert, et ce qui le montre. */
let opened = null;

export const isChoiceOpen = (id) => opened?.id === id;

/** `bar` : la barre ; `entry` : `{ id, label, tabs, selectedTab }` ; `onSelect(id)` : onglet choisi. */
export function toggleBarChoice(bar, entry, onSelect) {
  const wasOpen = isChoiceOpen(entry.id);
  closeBarChoice();
  if (wasOpen) return;
  const { backdrop, choice } = render("bar-choice").refs;
  choice.ariaLabel = entry.label;
  choice.append(...entry.tabs.map((tab) => createChoice(tab, entry.selectedTab, onSelect)));
  backdrop.addEventListener("click", closeBarChoice);
  document.addEventListener("keydown", closeOnEscape);
  document.body.append(backdrop, choice);
  opened = { id: entry.id, backdrop, choice };
  place(choice, bar, findButton(bar, entry.id));
  showExpanded(bar);
}

export function closeBarChoice() {
  if (!opened) return;
  const { id, backdrop, choice } = opened;
  opened = null;
  document.removeEventListener("keydown", closeOnEscape);
  backdrop.remove();
  choice.remove();
  document.querySelector(`#tbar [data-tb="${id}"]`)?.setAttribute("aria-expanded", "false");
}

function closeOnEscape({ key }) {
  if (key === "Escape") closeBarChoice();
}

const findButton = (bar, id) => bar.querySelector(`[data-tb="${id}"]`);
const showExpanded = (bar) => findButton(bar, opened.id).setAttribute("aria-expanded", "true");

function createChoice({ id, label, icon }, selectedTab, onSelect) {
  const { button, label: name } = render("bar-choice-button").refs;
  button.prepend(createIcon(icon));
  name.textContent = label;
  button.classList.toggle("on", id === selectedTab);
  button.addEventListener("click", () => {
    closeBarChoice();
    onSelect(id);
  });
  return button;
}

/** Au-dessus de son bouton, sans sortir de l'écran. */
function place(choice, bar, button) {
  const { left, width } = button.getBoundingClientRect();
  const furthest = document.documentElement.clientWidth - choice.offsetWidth - MARGIN;
  const centered = left + (width - choice.offsetWidth) / 2;
  updateCssVariables(choice, {
    "--left": `${Math.max(MARGIN, Math.min(furthest, centered))}px`,
    "--bar-height": `${bar.offsetHeight}px`,
  });
}
