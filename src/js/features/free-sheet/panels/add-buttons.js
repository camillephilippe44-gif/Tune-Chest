/** Boutons « ＋ 4 mesures », « ＋ Titre »… sous la feuille ou sous l'élément choisi. */
import { createButton } from "../button.js";
import { ANNOTATE } from "../editor.js";
import { addElement } from "../element-actions.js";
import { BARS, DIAGRAMS } from "../elements.js";
import { render } from "../templates.js";

const OTHER_COUNTS = [1, 2, 3, 5, 6, 7, 12, 16];

/** `openInk(mode)` sort le stylet ; `focusText(id)` place le curseur dans un texte ajouté. */
export function createAddButtons(editor, { openInk, focusText }) {
  const { state } = editor;
  const choose = (choice) => {
    state.choice = choice;
    editor.redraw();
  };
  if (state.choice === "count") {
    const { content, refs } = render("bar-count");
    refs.counts.append(
      ...OTHER_COUNTS.map((count) => createButton(count, () => addElement(editor, BARS, count))),
    );
    refs.cancel.addEventListener("click", () => choose(""));
    return content;
  }

  const { content, refs } = render("add-buttons");
  for (const button of content.querySelectorAll("[data-bars]")) {
    const count = Number(button.dataset.bars);
    button.addEventListener("click", () => addElement(editor, BARS, count));
  }
  for (const button of content.querySelectorAll("[data-kind]")) {
    const { kind } = button.dataset;
    button.addEventListener("click", () => {
      const { id } = addElement(editor, kind);
      if (kind !== DIAGRAMS) focusText(id);
    });
  }
  refs.otherCount.addEventListener("click", () => choose("count"));
  refs.pen.addEventListener("click", () => openInk(ANNOTATE));
  return content;
}
