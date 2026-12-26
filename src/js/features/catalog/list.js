/** Liste de Mes morceaux et de À apprendre : groupes de cartes. */
import { setCssVariables } from "../../shared/dom.js";
import { getActiveTab, getTunes, stopPlayback } from "../../bridges/common.js";
import { isWideLayout, searchToAdd } from "../../bridges/catalog.js";
import { forgetOpenScore, getRhythmColor, matchesQuery, rankRhythm } from "../../bridges/tune.js";
import { openGroups, toggle } from "./card-state.js";
import { areDraftsShown, filterTunes, isSearching } from "./filters.js";
import { groupTunes, sortTunes } from "./grouping.js";
import { drawPreviews } from "./previews.js";
import { redrawList } from "./redraw.js";
import { drawOpenScore } from "./score-panel.js";
import { drawSetsToLearn } from "./sets-to-learn.js";
import { createSelectableCard, isSelecting, setShownTunes } from "./selection.js";
import { splitStyles } from "./styles.js";
import { render } from "./templates.js";
import { createClosedCard, createOpenCard, isTuneOpen } from "./tune-card.js";
import { getFilters } from "./state.js";
import { listRepertoires } from "../../shared/repertoires.js";

const NOTHING_TO_LEARN =
  "Rien à apprendre pour l’instant. Ajoute un titre depuis « Ajouter »," +
  " ou touche « À apprendre » sur un morceau.";
const NO_TUNE = "Aucun morceau. Va dans « Ajouter un morceau » pour coller un morceau en ABC.";

export function drawList() {
  const list = document.getElementById("list");
  const tab = getActiveTab();
  forgetOpenScore();
  if (tab === "learn") drawSetsToLearn(document.getElementById("setsToLearn"));
  if (tab === "learn" && !getTunes().some(({ learn }) => learn)) {
    list.replaceChildren(createMessage(NOTHING_TO_LEARN));
    return;
  }
  if (!getTunes().length) {
    list.replaceChildren(createMessage(NO_TUNE));
    return;
  }

  const filters = getFilters();
  const tunes = filterTunes(getTunes(), filters, tab, {
    now: Date.now(),
    matchesText: matchesQuery,
    getStyles: splitStyles,
  });
  const openCard = {};
  list.replaceChildren(
    ...createGroups(tunes, filters, tab, openCard),
    ...(filters.q.trim() && tab !== "learn" ? [createAddCard(filters.q.trim(), tunes)] : []),
  );
  setShownTunes(tunes);
  drawPreviews(list);
  document.getElementById("lcnt").textContent =
    `${tunes.length} morceau${tunes.length > 1 ? "x" : ""}`;
  if (openCard.card) drawOpenScore(openCard.tune, openCard.card);
}

function createMessage(text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  return content;
}

/** Un tri par date se lit d'un bloc, comme les brouillons : pas de groupes. */
function getGrouping(filters, tab) {
  const isUngrouped = ["added", "oldest"].includes(filters.o) || areDraftsShown(filters, tab);
  return isUngrouped ? "" : filters.g;
}

function createGroups(tunes, filters, tab, openCard) {
  const grouping = getGrouping(filters, tab);
  const isFoldable = Boolean(grouping) && tab !== "learn" && !isSearching(filters, tab);
  const groups = groupTunes(tunes, grouping, filters.o, {
    rankRhythm,
    contexts: listRepertoires(),
  });
  return groups.flatMap(({ label, tunes: grouped }) => {
    const key = `${grouping}|${label}`;
    const isOpen = !isFoldable || openGroups.has(key);
    const header = createGroupHeader(label, grouped.length, {
      isOpen,
      color: grouping === "rhythm" && getRhythmColor(label),
      onToggle: isFoldable && (() => toggleGroup(key)),
    });
    if (!isOpen) return [header];
    return [header, ...sortTunes(grouped, filters).flatMap((tune) => createCards(tune, openCard))];
  });
}

function toggleGroup(key) {
  toggle(openGroups, key);
  redrawList();
}

function createGroupHeader(label, tuneCount, { isOpen, color, onToggle }) {
  const { header, arrow, ...refs } = render("group").refs;
  refs.label.textContent = label === "?" ? "Rythme non précisé" : label;
  refs.count.textContent = tuneCount;
  if (color) setCssVariables(header, { "--rc": color });
  if (onToggle) {
    header.classList.add("t");
    header.classList.toggle("open", isOpen);
    header.addEventListener("click", onToggle);
  } else {
    arrow.remove();
  }
  return header;
}

/** Un morceau présent dans plusieurs groupes n'est ouvert que dans le premier. */
function createCards(tune, openCard) {
  if (isSelecting()) return [createSelectableCard(tune)];
  if (!isTuneOpen(tune) || openCard.card) return [createClosedCard(tune)];
  Object.assign(openCard, { tune, card: createOpenCard(tune) });
  if (!isWideLayout()) return [openCard.card];
  return [createClosedCard(tune, { isSelected: true }), openCard.card];
}

function createAddCard(title, tunes) {
  const { content, refs } = render("search-to-add");
  refs.question.textContent = tunes.length
    ? "Ce n’est pas le bon ?"
    : `« ${title} » n’est pas dans tes morceaux.`;
  refs.search.textContent = `🔍 Chercher « ${title} » pour l’ajouter`;
  refs.search.addEventListener("click", () => {
    getFilters().q = "";
    stopPlayback();
    searchToAdd(title);
  });
  return content;
}
