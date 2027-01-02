/** Correction d'une figure pendant le céilí, par-dessus le plein écran. */
import { openDialog } from "../../../shared/dom.js";
import { saveData } from "../../../bridges/common.js";
import { createFigureCard } from "../figure-card.js";
import { render } from "../templates.js";

export function openLiveFix(set, figure, onClose) {
  const { refs } = render("live-fix");
  const close = openDialog(refs.dialog, onClose);
  for (const button of [refs.close, refs.done]) button.addEventListener("click", close);
  refs.title.textContent = set.name;
  const draw = () => {
    const index = set.figs.indexOf(figure);
    if (index < 0) close();
    else refs.figure.replaceChildren(createFigureCard(set, index, saveAndDraw));
  };
  const saveAndDraw = () => {
    saveData();
    draw();
  };
  draw();
}
