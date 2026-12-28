/** Morceaux déjà choisis dans l'éditeur, à déplacer ou à retirer. */
import { countBars, getCategoryLabel, guessCategory } from "./category.js";
import { getDraft, listTitles, moveTune, removeTune } from "./draft.js";
import { createMessage, render } from "./templates.js";

export function fillDraftTunes(container, onChange) {
  const { ids } = getDraft();
  if (!ids.length) {
    const hint = "Ajoute tes morceaux dans l’ordre où tu les joues, avec ＋ Ajouter.";
    container.replaceChildren(createMessage(hint));
    return;
  }
  const { title } = render("draft-title").refs;
  const category = getCategoryLabel(guessCategory(ids));
  title.textContent = `Dans la suite (${countBars(ids)} mesures) · ${category}`;
  const rows = listTitles().map((name, position) => createRow(name, position, onChange));
  container.replaceChildren(title, ...rows);
}

function createRow(name, position, onChange) {
  const { row, title, up, down, remove } = render("draft-tune").refs;
  title.textContent = `${position + 1}. ${name}`;
  const bind = (button, change) =>
    button.addEventListener("click", () => {
      change();
      onChange();
    });
  bind(up, () => moveTune(position, -1));
  bind(down, () => moveTune(position, 1));
  bind(remove, () => removeTune(position));
  return row;
}
