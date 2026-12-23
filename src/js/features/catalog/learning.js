/** « Je l'ai appris » : le morceau passe dans Mes morceaux, avec son nouveau niveau. */
import { notify } from "../../bridges/common.js";
import { closePanel, isPanelOpen, togglePanel } from "./card-state.js";
import { getLevelLabel } from "./labels.js";
import { redrawList, saveAndRedraw } from "./redraw.js";
import { render } from "./templates.js";

export function createLearningPanel(tune) {
  if (!tune.learn) return "";
  const { content, refs } = render("learning");
  refs.learned.addEventListener("click", () => {
    togglePanel("level", tune);
    redrawList();
  });
  if (isPanelOpen("level", tune)) {
    refs.levels.append(...[1, 2, 3, 0].map((level) => createLevelButton(tune, level)));
  } else {
    refs.levels.remove();
  }
  return content;
}

function createLevelButton(tune, level) {
  const button = document.createElement("button");
  button.textContent = level ? getLevelLabel(level) : "Sans préciser";
  button.addEventListener("click", () => {
    Object.assign(tune, { learn: false, wip: false, lvl: level });
    closePanel("level");
    saveAndRedraw();
    notify(`« ${tune.title} » est maintenant dans Mes morceaux.`);
  });
  return button;
}

/** Un morceau renvoyé dans « À apprendre » perd son niveau. */
export function toggleLearning(tune) {
  tune.learn = !tune.learn;
  if (tune.learn) tune.lvl = 0;
  saveAndRedraw();
}
