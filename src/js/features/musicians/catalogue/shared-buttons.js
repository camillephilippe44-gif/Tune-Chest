/** « N en commun », « N que tu n'as pas » : pour les morceaux, suites, grilles et chansons. */
import { createNote, render } from "../templates.js";
import { filters } from "./filter-panel.js";

const LABELS = {
  com: (count) => `🤝 ${count} en commun`,
  new: (count) => `✨ ${count} que tu n’as pas`,
};

/** `items` : tout ce que montre l'onglet ; `isKnown` : je l'ai déjà. */
export function createSharedButtons(items, isKnown, onChange) {
  const sharedCount = items.filter(isKnown).length;
  const counts = { com: sharedCount, new: items.length - sharedCount };
  return Object.entries(counts).map(([value, count]) => {
    const { button, label, clear } = render("shared-button").refs;
    const isActive = filters.shared === value;
    label.textContent = LABELS[value](count);
    clear.hidden = !isActive;
    button.classList.toggle("p", isActive);
    button.setAttribute("aria-pressed", isActive);
    button.disabled = !count && !isActive;
    button.addEventListener("click", () => {
      filters.shared = isActive ? "" : value;
      onChange();
    });
    return button;
  });
}

/** Vrai si l'élément passe le choix « en commun » ou « que tu n'as pas » en cours. */
export const matchesShared = (item, isKnown) =>
  !filters.shared || isKnown(item) === (filters.shared === "com");

/** Rien ne correspond : le dire, et proposer de tout revoir. */
export function createEmptyList(text, onShowAll) {
  const { content, refs } = render("empty-list");
  refs.note.replaceWith(createNote(text));
  refs.showAll.addEventListener("click", onShowAll);
  return content;
}
