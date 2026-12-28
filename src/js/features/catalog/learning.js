/**
 * Où on en est d'un morceau à apprendre. « Je l'ai appris » : il passe dans Mes morceaux, avec son
 * nouveau niveau.
 */
import { notify } from "../../bridges/common.js";
import { getProgress, markLearned, PROGRESS, setProgress } from "../../shared/learning-progress.js";
import { closePanel, isPanelOpen, togglePanel } from "./card-state.js";
import { getLevelLabel } from "./labels.js";
import { redrawList, saveAndRedraw } from "./redraw.js";
import { render } from "./templates.js";

export function createLearningPanel(tune) {
  if (!tune.learn) return "";
  const { content, refs } = render("learning");
  refs.steps.append(...PROGRESS.slice(1).map((progress) => createStepButton(tune, progress)));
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

/** Toucher le degré déjà choisi revient à « pas commencé ». */
function createStepButton(tune, { step, symbol, name }) {
  const button = document.createElement("button");
  const isChosen = getProgress(tune) === step;
  button.textContent = `${symbol} ${name}`;
  button.classList.toggle("p", isChosen);
  button.setAttribute("aria-pressed", isChosen);
  button.addEventListener("click", () => {
    setProgress(tune, isChosen ? 0 : step);
    saveAndRedraw();
  });
  return button;
}

function createLevelButton(tune, level) {
  const button = document.createElement("button");
  button.textContent = level ? getLevelLabel(level) : "Sans préciser";
  button.addEventListener("click", () => {
    markLearned(tune, level);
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
