/** Liste des suites, rangées par rythme. */
import { last } from "../../shared/lists.js";
import { listTunesToLearn } from "../../shared/tunes-to-learn.js";
import { isWideLayout } from "../../bridges/catalog.js";
import { findTune, getActiveTab, getSets } from "../../bridges/common.js";
import { matchesQuery } from "../../bridges/tune.js";
import { openGroups, openOnly, openSets, toggle } from "./card-state.js";
import { countBars, getCategory } from "./category.js";
import { findEditedIndex } from "./draft.js";
import { isInView, showDrafts } from "./drafts.js";
import { createEditor } from "./editor.js";
import { filterSets, sortSets } from "./filters.js";
import { filters } from "./filter-panel.js";
import { createGroupHeader, groupByCategory } from "./groups.js";
import { redrawList, redrawScreen, scrollToSet } from "./redraw.js";
import { drawSelectionBar, isSelecting, setShownSets } from "./selection.js";
import { createSetCard } from "./set-card.js";
import { createMessage } from "./templates.js";

export function drawList() {
  const list = document.getElementById("slist");
  if (!list) return;
  if (!getSets().length) {
    list.replaceChildren(
      createMessage(
        "Aucune suite pour l’instant. Une suite, ce sont des morceaux joués à la file, " +
          "sans s’arrêter. Crée la première avec ＋ Nouvelle suite.",
      ),
    );
    return;
  }
  const entries = findSets();
  setShownSets(entries.map(({ index }) => index));
  drawSelectionBar();
  // Les partitions ne se dessinent bien qu'une fois les cartes dans la page.
  const scoreDrawings = [];
  const shownIndex = getShownIndex();
  const createCards = ({ set, index }) => {
    const create = (state) => createSetCard(set, index, scoreDrawings, state);
    if (!isWideLayout()) {
      const card = create({ isOpen: openSets.has(index) });
      return isEdited(index) ? [card, createInlineEditor(index)] : [card];
    }
    if (index !== shownIndex) return [create({ isOpen: false })];
    const shown = isEdited(index) ? createInlineEditor(index) : create({ isOpen: true });
    return [create({ isOpen: false, isSelected: true }), shown];
  };
  const scrollBack = keepScroll(list, shownIndex);
  const cards = filters.grouping
    ? createGroups(entries, createCards)
    : entries.flatMap(createCards);
  list.replaceChildren(...(cards.length ? cards : [createMessage("Aucun résultat.")]));
  for (const drawScore of scoreDrawings) drawScore();
  scrollBack();
}

/** Grand écran : suite de la colonne de droite, ou `undefined`. */
const getShownIndex = () => (isWideLayout() && !isSelecting() ? last([...openSets]) : undefined);

/** La colonne de droite garde sa place quand la même suite est redessinée. */
function keepScroll(list, shownIndex) {
  const findPane = () => list.querySelector(".card.tc.op");
  const pane = findPane();
  const isSame = pane && Number(pane.dataset.setIndex) === shownIndex;
  const top = isSame ? pane.scrollTop : 0;
  return () => {
    if (top && isWideLayout()) findPane()?.scrollTo(0, top);
  };
}

function findSets() {
  const entries = getSets().map((set, index) => ({
    set,
    index,
    titles: set.ids.map((id) => findTune(id)?.title || ""),
    barCount: countBars(set.ids),
    toLearnCount: listTunesToLearn(set).length,
  }));
  const inView = entries.filter(({ set }) => isInView(set));
  const found = new Set(filterSets(inView, filters, matchesQuery));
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
    if (isWideLayout()) openOnly(index);
    redrawScreen();
    revealSet(index);
    scrollToSet(index);
  };
  return createEditor({ onClose, isInline: true });
}

function createGroups(entries, createCards) {
  const groups = groupByCategory(entries, ({ set }) => getCategory(set));
  const areAllOpen =
    Boolean(filters.text || filters.context || filters.learning) || groups.length === 1;
  return groups.flatMap(([category, grouped]) => {
    const isOpen =
      areAllOpen || openGroups.has(category) || grouped.some(({ index }) => isEdited(index));
    const header = createGroupHeader(category, grouped.length, isOpen, () => {
      toggle(openGroups, category);
      redrawList();
    });
    return [header, ...(isOpen ? grouped.flatMap(createCards) : [])];
  });
}

/** Carte d'une suite, son groupe déplié au besoin (index alphabétique). `null` si un filtre la cache. */
export function revealSet(index) {
  const findCard = () => document.querySelector(`#slist [data-set-index="${index}"]`);
  if (!findCard()) {
    showDrafts(Boolean(getSets()[index].draft));
    openGroups.add(getCategory(getSets()[index]));
    drawList();
  }
  return findCard();
}
