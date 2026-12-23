/** Un set : ses figures. */
import { saveData, showScreen, stopPlayback } from "../../bridges/common.js";
import { bindName, createActions, describeMissingTags } from "./actions.js";
import { createFigureCard } from "./figure-card.js";
import { createNewFigure, describeFigures } from "./model/programs.js";
import { NONE, getOpenProgram, getOpenSet, state } from "./state.js";
import { render } from "./templates.js";

export function drawSet(redraw) {
  const set = getOpenSet();
  const { content, refs } = render("set");
  const saveAndRedraw = () => {
    saveData();
    redraw();
  };
  refs.programName.textContent = getOpenProgram().name;
  refs.back.addEventListener("click", () => {
    stopPlayback();
    state.set = NONE;
    redraw();
  });
  bindName(refs.name, set);
  const { figures, bars } = describeFigures(set.figs);
  refs.summary.textContent = `${figures} figures · ${bars} mesures${describeMissingTags()}`;
  const part = { name: set.name, sets: [set] };
  refs.actions.replaceWith(
    createActions(part, { filledMessage: "Set rempli !", redraw, onIncludeOthers: redraw }),
  );
  refs.figures.replaceWith(
    ...set.figs.map((figure, index) => createFigureCard(set, index, saveAndRedraw)),
  );
  refs.addFigure.addEventListener("click", () => {
    set.figs.push(createNewFigure());
    saveAndRedraw();
  });
  showScreen(content);
}
