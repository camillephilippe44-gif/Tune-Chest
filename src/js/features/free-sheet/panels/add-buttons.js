/** Boutons « ＋ 4 mesures », « ＋ Titre »… sous la feuille ou sous l'élément choisi. */
import { createSplitIcon } from "../../../bridges/sheet.js";
import { BLOCK_SPLITS } from "../../../shared/music/bar-places.js";
import { createButton } from "../button.js";
import { ANNOTATE } from "../editor.js";
import { addElement, addScoreBlock } from "../element-actions.js";
import { BARS, DIAGRAMS } from "../elements.js";
import { render } from "../templates.js";

const OTHER_COUNTS = [1, 2, 3, 5, 6, 7, 12, 16];

/** `openInk(mode)` sort le stylet ; `focusText(id)` place le curseur dans un texte ajouté. */
export function createAddButtons(editor, { openInk, focusText }) {
  const { state } = editor;
  const isScore = Boolean(editor.getSubject().scoreKey);
  const addBars = (count) =>
    isScore ? addScoreBlock(editor, count) : addElement(editor, BARS, count);
  const choose = (choice) => {
    state.choice = choice;
    editor.redraw();
  };
  if (state.choice === "count") {
    const { content, refs } = render("bar-count");
    refs.counts.append(...OTHER_COUNTS.map((count) => createButton(count, () => addBars(count))));
    refs.splits.replaceWith(isScore ? "" : createBlockSplits(editor));
    refs.cancel.addEventListener("click", () => choose(""));
    return content;
  }

  const { content, refs } = render("add-buttons");
  refs.splits.replaceWith(isScore ? "" : createBlockSplits(editor));
  if (isScore) refs.diagrams.remove();
  for (const button of content.querySelectorAll("[data-bars]")) {
    const count = Number(button.dataset.bars);
    button.addEventListener("click", () => addBars(count));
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

/** Type de mesure du prochain bloc : 1, 2 ou 4 accords par mesure. */
function createBlockSplits(editor) {
  const { state } = editor;
  const { content, refs } = render("block-splits");
  refs.buttons.append(
    ...BLOCK_SPLITS.map(({ shape, beats }) => {
      const isOn = state.blockSplit.length === beats.length;
      const button = createButton(
        createSplitIcon(shape),
        () => {
          state.blockSplit = beats;
          editor.redraw();
        },
        { isOn },
      );
      button.append(beats.length);
      button.ariaLabel = `Accords par mesure : ${beats.length}`;
      button.ariaPressed = String(isOn);
      return button;
    }),
  );
  return content;
}
