/** Flèches, espace et entrée dans Mes morceaux et À apprendre. */
import { getActiveTab, redrawTuneList, stopPlayback } from "../../bridges/common.js";
import { getOpenTuneId, setOpenTuneId } from "../../bridges/catalog.js";
import { openFirstGroup } from "./folded-groups.js";

const TABS = ["cat", "learn", "kelly"];
const STEPS = { ArrowUp: -1, ArrowDown: 1 };
const CARDS = "#list .card.tc[data-id]";
const PLAY_BUTTON = '[data-a="play"]';

export function readTuneListKey(event) {
  if (!TABS.includes(getActiveTab()) || !document.getElementById("list")) return;
  const cards = [...document.querySelectorAll(CARDS)];
  if (!cards.length) {
    openFirstGroup(event, "#list");
    return;
  }
  // Sur grand écran, le morceau ouvert est aussi dans la colonne de droite.
  const ids = [...new Set(cards.map(({ dataset }) => dataset.id))];
  const openIndex = ids.indexOf(String(getOpenTuneId()));
  const step = STEPS[event.key];
  if (step) {
    event.preventDefault();
    const next = Math.max(0, Math.min(ids.length - 1, openIndex + step));
    openCard(ids[openIndex < 0 ? 0 : next]);
  } else if (openIndex >= 0) readOpenCardKey(event, findOpenCard(ids[openIndex]));
}

function readOpenCardKey(event, card) {
  if (event.key === "Enter") {
    event.preventDefault();
    showCard(null);
    return;
  }
  const button = event.key === " " && card?.querySelector(PLAY_BUTTON);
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

/** Carte dépliée d'un morceau : celle qui a le bouton pour écouter. */
const findOpenCard = (id) =>
  document.querySelector(`#list .card.tc.op[data-id="${CSS.escape(id)}"]`);
