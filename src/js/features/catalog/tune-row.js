/** Carte de morceau des autres écrans (recherche, ajout, suites…) : aperçu, ou partition entière. */
import { setCssVariables } from "../../shared/dom.js";
import { findTune, getActiveTab, playTunes, stopPlayback } from "../../bridges/common.js";
import {
  applyTempo,
  getBeatsPerMinute,
  getPlayableAbc,
  getRhythmColor,
  playScore,
  renderPlayableScore,
  togglePlayback,
} from "../../bridges/tune.js";
import { drawPreviews } from "./previews.js";
import { createTuneHead } from "./tune-head.js";
import { render } from "./templates.js";

/** Morceaux dont la partition entière est affichée. */
const unfolded = new Set();
/** Partitions dessinées, suivies pendant la lecture. */
const visuals = new Map();
const watchedRoots = new WeakSet();

/** `before` : élément devant le titre. `after` : élément à droite. `below` : sous la carte. */
export function createTuneRow(tune, { before, after, below } = {}) {
  const id = String(tune.id);
  const isUnfolded = unfolded.has(id);
  const { refs } = render("tune-row");
  refs.card.dataset.tr = id;
  setCssVariables(refs.card, { "--rc": getRhythmColor(tune.rhythm) });

  const buttons = document.createDocumentFragment();
  if (after) buttons.append(after);
  if (tune.abc) buttons.append(createShowButton(isUnfolded));
  const { content, play } = createTuneHead(tune, {
    before,
    after: buttons,
    showsLearning: getActiveTab() !== "learn",
  });
  if (play) play.dataset.tra = "qp";
  refs.card.prepend(content);
  fillScore(refs, tune, isUnfolded);
  if (below) refs.card.append(below);
  return refs.card;
}

function createShowButton(isUnfolded) {
  const { button } = render("show-score").refs;
  button.textContent = isUnfolded ? "▴" : "👁";
  button.classList.toggle("p", isUnfolded);
  return button;
}

function fillScore(refs, tune, isUnfolded) {
  if (!tune.abc) refs.score.remove();
  if (!tune.abc || !isUnfolded) refs.player.remove();
  if (isUnfolded) {
    refs.score.dataset.fullScore = tune.id;
    refs.score.classList.add("clickable-score");
    refs.tempo.textContent = getBeatsPerMinute();
    refs.tempoSlider.setAttribute("value", getBeatsPerMinute());
  } else {
    refs.score.classList.add("tc4");
    refs.score.dataset.p4 = tune.id;
  }
}

/** Dessine les partitions des cartes ; à appeler une fois les cartes dans la page. */
export function drawTuneRows(root) {
  if (!root) return;
  drawPreviews(root);
  for (const element of root.querySelectorAll("[data-full-score]")) {
    const tune = findTune(element.dataset.fullScore);
    if (!tune?.abc) continue;
    try {
      visuals.set(String(tune.id), renderPlayableScore(element, getPlayableAbc(tune)));
    } catch (error) {
      console.warn("Partition illisible", error);
    }
  }
  if (watchedRoots.has(root)) return;
  watchedRoots.add(root);
  root.addEventListener("input", ({ target }) => {
    if (target.dataset?.tra === "bpm") applyTempo(target.value);
  });
}

/** Traite un clic sur une carte. Rend `true` si le clic était pour elle. */
export function handleTuneRowClick(event, redraw) {
  const card = event.target.closest("[data-tr]");
  const tune = card && findTune(card.dataset.tr);
  if (!tune) return false;
  const button = event.target.closest("[data-tra]");
  const action = button ? button.dataset.tra : isOnFace(event.target) && "pv";
  if (!action) return false;
  if (action === "bpm") return true;

  event.stopPropagation();
  if (action === "qp") {
    togglePlayback(button, "■", () => playTunes([getPlayableAbc(tune)]));
  } else if (action === "play") {
    togglePlayback(button, "■ Stop", () => {
      applyTempo(card.querySelector('[data-tra="bpm"]').value);
      playScore(tune, visuals.get(String(tune.id)));
    });
  } else if (tune.abc) {
    toggleFullScore(String(tune.id));
    redraw();
  }
  return true;
}

/** Toucher le titre ou l'aperçu ouvre la partition entière. */
export const isOnFace = (target) =>
  Boolean(target.closest(".tcx") || (target.closest(".tc4") && !target.closest(".abcsw")));

function toggleFullScore(id) {
  if (!unfolded.delete(id)) unfolded.add(id);
  stopPlayback();
}
