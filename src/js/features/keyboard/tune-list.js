/** Flèches, espace et entrée dans Mes morceaux et À apprendre. */
import { getActiveTab, redrawTuneList, stopPlayback } from "../../shared/legacy.js";
import { getOpenTuneId, setOpenTuneId } from "../../shared/legacy-catalog.js";

const TABS = ["cat", "learn"];
const STEPS = { ArrowUp: -1, ArrowDown: 1 };
const CARDS = "#list .card.tc[data-id]";
const PLAY_BUTTON = '[data-a="play"]';

export function readTuneListKey(event) {
  if (!TABS.includes(getActiveTab())) return;
  const cards = [...document.querySelectorAll(CARDS)];
  if (!cards.length) return;
  const openIndex = cards.findIndex(({ dataset }) => dataset.id === String(getOpenTuneId()));
  const step = STEPS[event.key];
  if (step) {
    event.preventDefault();
    const next = Math.max(0, Math.min(cards.length - 1, openIndex + step));
    openCard(cards[openIndex < 0 ? 0 : next].dataset.id);
  } else if (openIndex >= 0) readOpenCardKey(event, cards[openIndex]);
}

function readOpenCardKey(event, card) {
  if (event.key === "Enter") {
    event.preventDefault();
    showCard(null);
    return;
  }
  const button = event.key === " " && card.querySelector(PLAY_BUTTON);
  if (!button) return;
  event.preventDefault();
  button.click();
}

function openCard(id) {
  showCard(id);
  const card = document.querySelector(`#list .card.tc[data-id="${CSS.escape(id)}"]`);
  card?.scrollIntoView({ block: "start", behavior: "smooth" });
}

function showCard(id) {
  stopPlayback();
  setOpenTuneId(id);
  redrawTuneList();
}
