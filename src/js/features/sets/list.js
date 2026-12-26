/** Liste des suites, rangées par rythme. */
import { setCssVariables } from "../../shared/dom.js";
import { findTune, getActiveTab, getSets } from "../../bridges/common.js";
import { getRhythmColor, matchesQuery, rankRhythm } from "../../bridges/tune.js";
import { openGroups, toggle } from "./card-state.js";
import { MEDLEY, UNKNOWN, countBars, getCategory } from "./category.js";
import { findEditedIndex } from "./draft.js";
import { createEditor } from "./editor.js";
import { filterSets, sortSets } from "./filters.js";
import { filters } from "./filter-panel.js";
import { redrawList, redrawScreen, scrollToSet } from "./redraw.js";
import { drawSelectionBar, setShownSets } from "./selection.js";
import { createSetCard } from "./set-card.js";
import { createMessage, render } from "./templates.js";

/** Les medleys viennent après tous les rythmes. */
const MEDLEY_RANK = 40;

export function drawList() {
  const list = document.getElementById("slist");
  if (!list) return;
  if (!getSets().length) {
    list.replaceChildren(createMessage("Aucune suite enregistrée."));
    return;
  }
  const entries = findSets();
  setShownSets(entries.map(({ index }) => index));
  drawSelectionBar();
  // Les partitions ne se dessinent bien qu'une fois les cartes dans la page.
  const scoreDrawings = [];
  const createCards = ({ set, index }) => {
    const card = createSetCard(set, index, scoreDrawings);
    return isEdited(index) ? [card, createInlineEditor(index)] : [card];
  };
  const cards = filters.grouping
    ? createGroups(entries, createCards)
    : entries.flatMap(createCards);
  list.replaceChildren(...(cards.length ? cards : [createMessage("Aucun résultat.")]));
  for (const drawScore of scoreDrawings) drawScore();
}

function findSets() {
  const entries = getSets().map((set, index) => ({
    set,
    index,
    titles: set.ids.map((id) => findTune(id)?.title || ""),
    barCount: countBars(set.ids),
  }));
  const found = new Set(filterSets(entries, filters, matchesQuery));
  // La suite en cours de modification reste affichée, même si un filtre la cache.
  const shown = entries.filter((entry) => found.has(entry) || isEdited(entry.index));
  return sortSets(shown, filters.sort);
}

/** Vrai si une suite est modifiée dans la liste, sous sa carte. */
export const isEditedInList = () => getActiveTab() !== "newset" && findEditedIndex() >= 0;
const isEdited = (index) => isEditedInList() && index === findEditedIndex();

/** Formulaire sous la carte ; une fois fermé, on reste sur la suite. */
function createInlineEditor(index) {
  const onClose = () => {
    redrawScreen();
    revealSet(index);
    scrollToSet(index);
  };
  return createEditor({ onClose, isInline: true });
}

function createGroups(entries, createCards) {
  const groups = new Map();
  for (const entry of entries) {
    const category = getCategory(entry.set);
    groups.set(category, [...(groups.get(category) || []), entry]);
  }
  const areAllOpen = Boolean(filters.text || filters.context) || groups.size === 1;
  return [...groups].sort(compareGroups).flatMap(([category, grouped]) => {
    const isOpen =
      areAllOpen || openGroups.has(category) || grouped.some(({ index }) => isEdited(index));
    const header = createHeader(category, grouped.length, isOpen);
    return [header, ...(isOpen ? grouped.flatMap(createCards) : [])];
  });
}

const rank = (category) => (category === MEDLEY ? MEDLEY_RANK : rankRhythm(category));
const compareGroups = ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b);

function getGroupLabel(category) {
  if (category === MEDLEY) return "Medleys";
  return category === UNKNOWN ? "Rythme non précisé" : `Suites de ${category}`;
}

function createHeader(category, setCount, isOpen) {
  const { header, label, count } = render("group").refs;
  setCssVariables(header, { "--rc": getRhythmColor(category) });
  header.classList.toggle("open", isOpen);
  label.textContent = getGroupLabel(category);
  count.textContent = setCount;
  header.addEventListener("click", () => {
    toggle(openGroups, category);
    redrawList();
  });
  return header;
}

/** Carte d'une suite, son groupe déplié au besoin (index alphabétique). `null` si un filtre la cache. */
export function revealSet(index) {
  const findCard = () => document.querySelector(`#slist [data-set-index="${index}"]`);
  if (!findCard()) {
    openGroups.add(getCategory(getSets()[index]));
    drawList();
  }
  return findCard();
}
