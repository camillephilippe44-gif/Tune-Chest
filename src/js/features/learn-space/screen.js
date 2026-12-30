/**
 * Apprendre, onglet « S'entraîner » : la séance du jour, ce que je travaille, et un morceau à prendre
 * lentement. Les onglets Audios et Vidéos sont ceux du dictaphone et des vidéos.
 */
import {
  getSongs,
  getSpace,
  getTunes,
  goToTab,
  rememberPlace,
  showScreen,
} from "../../bridges/common.js";
import {
  addBandChoice,
  countMyHomework,
  getTodayProgress,
  isLearning,
} from "../../bridges/learn-space.js";
import { BAND, TEACHING } from "../../shared/apps.js";
import { createTuneChoice } from "./tune-choice.js";
import { describeCount, describeToday } from "./describe.js";
import { render } from "./templates.js";

export function showLearnSpace() {
  const { content, refs } = render("screen");
  const space = getSpace();
  refs.steps.append(...listSteps(space).map(createStep));
  // Dans Band, Réviser cherche déjà parmi les titres du groupe.
  if (space === BAND) refs.tunes.remove();
  else refs.tunes.append(createTuneChoice());
  for (const button of refs.tools.children) {
    button.addEventListener("click", () => open(button.dataset.tab));
  }
  addBandChoice(content, showLearnSpace);
  showScreen(content);
}

/** Lignes propres à chaque appli, puis celles de tout le monde. */
function listSteps(space) {
  const review = {
    tab: "rev",
    name: "🔁 Séance du jour",
    detail: describeToday(getTodayProgress()),
  };
  const toLearn = { tab: "learn", name: "📚 À apprendre", detail: describeToLearn() };
  const band = {
    tab: "bdp",
    name: "🎤 Réviser",
    detail: "Une setlist, une suite ou une chanson du groupe",
  };
  const homework = { tab: "crh", name: "📝 À travailler", detail: describeHomework() };
  const media = { tab: "dic", name: "🎧 Audio et vidéo", detail: "Ralentir, répéter un passage" };
  if (space === BAND) return [band, review, toLearn];
  if (space === TEACHING) return [...(isLearning() ? [homework] : []), review, toLearn, media];
  return [review, toLearn];
}

function describeToLearn() {
  const isToLearn = ({ learn }) => learn;
  const tunes = getTunes().filter(isToLearn).length;
  const songs = getSongs().filter(isToLearn).length;
  const counts = [describeCount(tunes, "morceau"), describeCount(songs, "chanson")];
  return counts.filter(Boolean).join(" · ") || "Ce que tu veux savoir jouer";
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
