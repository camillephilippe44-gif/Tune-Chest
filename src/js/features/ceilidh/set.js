/** Un set : ses figures. */
import { confirmAction, saveData, showScreen, stopPlayback } from "../../bridges/common.js";
import { bindName, createActions, describeMissingTags } from "./actions.js";
import { announceReuse, openPlayed } from "./played-dialog.js";
import { createFigureCard } from "./figure-card.js";
import { findPlayedSets, reuseSet } from "./model/played-sets.js";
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
  fillReuse(refs.reuse, set, saveAndRedraw);
  refs.figures.replaceWith(
    ...set.figs.map((figure, index) => createFigureCard(set, index, saveAndRedraw)),
  );
  refs.addFigure.addEventListener("click", () => {
    set.figs.push(createNewFigure());
    saveAndRedraw();
  });
  showScreen(content);
}

/** « ↺ Déjà joué » : seulement si un set du même nom est dans un autre programme. */
function fillReuse(button, set, onChange) {
  const program = getOpenProgram();
  const played = findPlayedSets(program, set.name);
  if (!played.length) {
    button.remove();
    return;
  }
  button.textContent = `↺ Set déjà joué (${played.length})`;
  const reuse = async (one) => {
    const question = "Remplacer les figures et les morceaux de ce set ?";
    if (set.figs.some(({ items }) => items.length) && !(await confirmAction(question))) return;
    announceReuse(reuseSet(program, set, one));
    onChange();
  };
  button.addEventListener("click", () =>
    openPlayed(
      `${set.name} : déjà joué`,
      played.map((one) => ({
        title: one.set.name,
        program: one.program,
        figures: one.set.figs,
        onChoose: () => reuse(one),
      })),
    ),
  );
}
