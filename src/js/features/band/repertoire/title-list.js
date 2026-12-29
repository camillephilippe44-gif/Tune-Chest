/** Titres du répertoire du groupe : une ou plusieurs natures ensemble, cherchées, filtrées, rangées. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { describeLongDuration } from "../../../shared/duration/duration.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { areUnfolded, foldCard, makeFoldable, setUnfolded } from "../folds/title-folds.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";
import { CURRENT, EVERYTHING, keepPlace, RESERVE } from "./reserve.js";
import {
  countFilters,
  filterTitles,
  keepUsefulFilters,
  listChoices,
  NO_DURATION,
  NO_FILTER,
  NO_GRID,
  NO_LYRICS,
} from "./title-filters.js";
import { createHeading, describeRhythm } from "./title-heading.js";
import { BY_NAME, isOrder, sortTitles } from "./title-order.js";

const NOTHING_FOUND = "Aucun titre avec ces filtres.";
const MISSING_LABELS = {
  [NO_GRID]: "Sans grille",
  [NO_DURATION]: "Sans durée",
  [NO_LYRICS]: "Sans paroles",
};
const LABELS = { rhythm: describeRhythm, missing: (name) => MISSING_LABELS[name] };

/** Gardés tant que l'appli est ouverte, pour un groupe de musiciens à la fois. */
const state = { bandName: "", place: CURRENT, filters: { ...NO_FILTER }, isPanelOpen: false };

/**
 * `parts` : natures affichées, `{ listTitles, listActions, emptyMessage }` (set-list.js,
 * tune-list.js, ../songs.js). `page` : `{ refresh(), open(id) }`.
 */
export function createTitleList(band, parts, page) {
  const { content, refs } = render("title-list");
  const titles = parts.flatMap(({ listTitles }) => listTitles(band, page));
  const cards = new Map();
  mountActions(
    refs.actions,
    parts.flatMap(({ listActions }) => listActions(band, page)),
    parts.length > 1,
  );
  if (!titles.length) {
    refs.tools.remove();
    refs.titles.append(createMessage(parts[0].emptyMessage));
    return content;
  }

  if (state.bandName !== band.name) {
    Object.assign(state, { bandName: band.name, place: CURRENT, filters: { ...NO_FILTER } });
  }
  const choices = listChoices(titles);
  state.filters = keepUsefulFilters(state.filters, choices);
  mountPlaces();
  mountOrder();
  mountFilters();
  mountFolding();
  draw();
  return content;

  /** Actuel, en réserve ou tout : utile seulement s'il y a des titres en réserve. */
  function mountPlaces() {
    if (!titles.some(({ isInReserve }) => isInReserve)) {
      state.place = CURRENT;
      refs.places.remove();
    }
    for (const button of refs.places.children) {
      button.addEventListener("click", () => showPlace(button.dataset.place));
    }
    refs.showReserve.addEventListener("click", () => showPlace(EVERYTHING));
  }

  function showPlace(place) {
    state.place = place;
    draw();
  }

  function mountOrder() {
    selectValue(refs.order, isOrder(view.ro) ? view.ro : BY_NAME);
    refs.order.addEventListener("change", () => {
      updateView({ ro: refs.order.value });
      draw();
    });
  }

  function mountFilters() {
    refs.text.value = state.filters.text;
    refs.text.addEventListener("input", () => change("text", refs.text.value));
    for (const [name, values] of Object.entries(choices)) {
      const field = refs[name];
      const describe = LABELS[name] || String;
      addOptions(
        field,
        values.map((value) => ({ value, label: describe(value) })),
      );
      field.hidden = !values.length;
      selectValue(field, state.filters[name]);
      field.addEventListener("change", () => change(name, field.value));
    }
    refs.showFilters.addEventListener("click", () => {
      state.isPanelOpen = !state.isPanelOpen;
      draw();
    });
    refs.clear.addEventListener("click", () => {
      state.filters = { ...NO_FILTER, text: state.filters.text };
      for (const name of Object.keys(choices)) refs[name].value = "";
      draw();
    });
  }

  /** Toutes les cartes d'un coup ; chacune a aussi son « ▾ ». */
  function mountFolding() {
    const showLabel = () => {
      refs.foldAll.textContent = areUnfolded() ? "Tout replier" : "Tout déplier";
    };
    refs.foldAll.addEventListener("click", () => {
      setUnfolded(!areUnfolded());
      for (const card of cards.values()) foldCard(card, !areUnfolded());
      showLabel();
    });
    showLabel();
  }

  function change(name, value) {
    state.filters[name] = value;
    draw();
  }

  function draw() {
    const found = filterTitles(titles, state.filters);
    const shown = keepPlace(found, state.place);
    const rows = sortTitles(shown, refs.order.value);
    refs.titles.replaceChildren(
      ...rows.map((row) => (row.group ? createHeading(row.group) : getCard(row))),
    );
    if (!shown.length) refs.titles.append(createMessage(NOTHING_FOUND));
    drawPanel();
    drawPlaces(found);
    const total = shown.reduce((sum, { duration }) => sum + (duration || 0), 0);
    refs.count.textContent = shown.length === 1 ? "1 titre" : `${shown.length} titres`;
    refs.duration.textContent = total ? `· ${describeLongDuration(total)}` : "";
  }

  /** Une recherche dans l'actuel signale ce qu'elle trouve en réserve. */
  function drawPlaces(found) {
    for (const button of refs.places.children) {
      const isShown = button.dataset.place === state.place;
      button.classList.toggle("on", isShown);
      button.ariaPressed = String(isShown);
    }
    const others = keepPlace(found, RESERVE).length;
    refs.showReserve.hidden = state.place !== CURRENT || !state.filters.text || !others;
    refs.showReserve.textContent = `🗄 Voir aussi en réserve (${others})`;
  }

  function drawPanel() {
    const count = countFilters(state.filters);
    refs.panel.hidden = !state.isPanelOpen;
    refs.showFilters.ariaExpanded = String(state.isPanelOpen);
    refs.showFilters.classList.toggle("on", count > 0);
    refs.filterCount.textContent = `${count || ""} ${state.isPanelOpen ? "▴" : "▾"}`;
    refs.clear.hidden = !count;
  }

  /** Une carte n'est faite qu'une fois : chercher ne coupe pas le morceau écouté. */
  function getCard(title) {
    if (!cards.has(title)) {
      const card = title.createCard();
      makeFoldable(card);
      card.classList.toggle("is-in-reserve", title.isInReserve);
      cards.set(title, card);
    }
    return cards.get(title);
  }
}

/** Une nature : ses boutons. Plusieurs : un seul bouton, qui ouvre la liste. */
function mountActions(row, actions, isGrouped) {
  const shown = isGrouped
    ? [{ label: "＋ Ajouter…", action: () => openActionSheet("Ajouter au répertoire", actions) }]
    : actions;
  for (const { label, action } of shown) {
    const { button } = render("title-action").refs;
    button.textContent = label;
    button.classList.toggle("p", !row.childElementCount);
    button.addEventListener("click", action);
    row.append(button);
  }
}
