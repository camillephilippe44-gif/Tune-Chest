/** Flèches, espace et entrée dans Mes suites. */
import { getActiveTab } from "../../bridges/common.js";
import { openFirstGroup } from "./folded-groups.js";

const TABS = ["sets", "learnsets"];
const STEPS = { ArrowUp: -1, ArrowDown: 1 };
const CARDS = "#slist .card[data-set-index]";
const UNFOLD = '[data-ref="unfold"]';
const PLAY = '[data-ref="reminder"]';

export function readSetListKey(event) {
  if (!TABS.includes(getActiveTab())) return;
  // Sur grand écran, la suite ouverte est aussi dans la colonne de droite.
  const cards = [...document.querySelectorAll(CARDS)];
  const places = [...new Set(cards.map(({ dataset }) => dataset.setIndex))];
  if (!places.length) {
    openFirstGroup(event, "#slist");
    return;
  }
  const opened = cards.find((card) => card.matches(".op, .wsel"))?.dataset.setIndex;
  const step = STEPS[event.key];
  if (step) {
    event.preventDefault();
    goToSet(places, opened, step);
  } else if (opened !== undefined) readOpenSetKey(event, opened);
}

function goToSet(places, opened, step) {
  const current = places.indexOf(opened);
  const next = current < 0 ? 0 : Math.max(0, Math.min(places.length - 1, current + step));
  if (next === current) return;
  if (current >= 0) press(opened, UNFOLD);
  press(places[next], UNFOLD);
  findCard(places[next])?.scrollIntoView({ block: "start", behavior: "smooth" });
}

function readOpenSetKey(event, opened) {
  const button = { Enter: UNFOLD, " ": PLAY }[event.key];
  if (!button) return;
  event.preventDefault();
  press(opened, button);
}

const findCard = (index) => document.querySelector(`#slist .card[data-set-index="${index}"]`);
const press = (index, button) => findCard(index)?.querySelector(button)?.click();
