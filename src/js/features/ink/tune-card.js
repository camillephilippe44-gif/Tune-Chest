/** Annotations d'une carte de morceau : sur la partition, et dans un bloc-notes en dessous. */
import { findTune } from "../../bridges/common.js";
import { drawTraces } from "./drawing.js";
import { CARD_LAYERS, isCardAnnotated, stopAnnotating } from "./state.js";
import { render } from "./templates.js";
import { createToolbar } from "./toolbar.js";
import { makeWritable } from "./writing.js";

const CARDS = ".card.tc";
const SCORE = ":scope > .score.abcvE";
const DRAWN_SCORE = "svg:not(.ink-layer)";
const PAD = ":scope > .ink-pad";
const TOOLBAR = ":scope > .ink-toolbar";
const BUTTON = "[data-annotates]";

export function updateCards() {
  for (const card of document.querySelectorAll(CARDS)) {
    const tune = findTune(card.dataset.id);
    if (tune) updateCard(card, tune);
  }
}

function updateCard(card, tune) {
  const isOpen = card.classList.contains("op");
  const isActive = isOpen && isCardAnnotated(tune.id);
  const score = card.querySelector(SCORE);
  if (score?.querySelector(DRAWN_SCORE)) {
    if (isOpen) writeOn(score, tune, CARD_LAYERS.score);
    drawTraces(score, tune[CARD_LAYERS.score], isActive);
  }
  updatePad(card, score, tune, isOpen && (isActive || tune[CARD_LAYERS.pad]?.length));
  updateToolbar(card, score, tune, isActive);
  card.querySelector(BUTTON)?.classList.toggle("on", isActive);
}

function writeOn(surface, { id: tuneId }, layer) {
  makeWritable(surface, { tuneId, layer, isActive: () => isCardAnnotated(tuneId) });
}

function updatePad(card, score, tune, isShown) {
  let pad = card.querySelector(PAD);
  if (!isShown || !score) {
    pad?.remove();
    return;
  }
  if (!pad) {
    ({ pad } = render("pad").refs);
    score.after(pad);
    writeOn(pad, tune, CARD_LAYERS.pad);
  }
  drawTraces(pad, tune[CARD_LAYERS.pad], true);
}

function updateToolbar(card, score, tune, isShown) {
  const toolbar = card.querySelector(TOOLBAR);
  if (!isShown) toolbar?.remove();
  if (!isShown || toolbar || !score) return;
  const onDone = () => {
    stopAnnotating();
    updateCards();
  };
  const layers = Object.values(CARD_LAYERS);
  const anchor = card.querySelector(PAD) || score;
  anchor.after(createToolbar(tune.id, layers, { onChange: updateCards, onDone }));
}
