/**
 * Apprendre, onglet « S'entraîner » : la séance du jour, et un morceau à prendre lentement. Les autres
 * onglets sont ceux d'« À apprendre », du dictaphone et des vidéos.
 */
import { getSpace, goToTab, rememberPlace, showScreen } from "../../bridges/common.js";
import {
  addBandChoice,
  countMyHomework,
  getTodayProgress,
  isLearning,
} from "../../bridges/learn-space.js";
import { TEACHING } from "../../shared/apps.js";
import { createTuneChoice } from "./tune-choice.js";
import { describeToday } from "./describe.js";
import { render } from "./templates.js";

export function showLearnSpace() {
  const { content, refs } = render("screen");
  const space = getSpace();
  refs.steps.append(...listSteps(space).map(createStep));
  refs.tunes.append(createTuneChoice());
  for (const button of refs.tools.children) {
    button.addEventListener("click", () => open(button.dataset.tab));
  }
  addBandChoice(content, showLearnSpace);
  showScreen(content);
}

/** Dans Teach, aussi les devoirs, et les enregistrements qui n'ont pas d'onglet ici. */
function listSteps(space) {
  const review = {
    tab: "rev",
    name: "🔁 Séance du jour",
    detail: describeToday(getTodayProgress()),
  };
  const homework = { tab: "crh", name: "📝 À travailler", detail: describeHomework() };
  const media = { tab: "dic", name: "🎧 Audio et vidéo", detail: "Ralentir, répéter un passage" };
  if (space === TEACHING) return [...(isLearning() ? [homework] : []), review, media];
  return [review];
}

function describeHomework() {
  const count = countMyHomework();
  return count ? `${count} à faire` : "Tout est fait";
}

function createStep({ tab, name, detail }) {
  const { button, ...refs } = render("step").refs;
  refs.name.textContent = name;
  refs.detail.textContent = detail;
  button.addEventListener("click", () => open(tab));
  return button;
}

function open(tab) {
  rememberPlace();
  goToTab(tab);
}
