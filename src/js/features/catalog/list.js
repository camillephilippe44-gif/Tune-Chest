/** Liste de Mes morceaux et de À apprendre : groupes de cartes. */
import { setCssVariables } from "../../shared/dom.js";
import { getActiveTab, stopPlayback } from "../../bridges/common.js";
import { isWideLayout, searchToAdd } from "../../bridges/catalog.js";
import { forgetOpenScore, getRhythmColor, matchesQuery, rankRhythm } from "../../bridges/tune.js";
import { openGroups, toggle } from "./card-state.js";
import { areDraftsShown, filterTunes, isSearching } from "./filters.js";
import { groupTunes, sortTunes } from "./grouping.js";
import { drawPreviews } from "./previews.js";
import { redrawList } from "./redraw.js";
import { drawOpenScore } from "./score-panel.js";
import { getSource, isForeign, listTunes } from "./source.js";
import { createSelectableCard, isSelecting, setShownTunes } from "./selection.js";
import { splitStyles } from "./styles.js";
import { render } from "./templates.js";
import { createClosedCard, createOpenCard, isTuneOpen } from "./tune-card.js";
import { getFilters } from "./state.js";
import { listRepertoires } from "../../shared/repertoires.js";

const NOTHING_TO_LEARN =
  "Rien à apprendre pour l’instant. Ajoute un titre depuis « Ajouter »," +
  " ou touche « À apprendre » sur un morceau.";
const NO_MATCH = "Aucun morceau ne correspond.";
const NO_TUNE =
  "Aucun morceau pour l’instant. Touche ＋ Ajouter pour en chercher un par son " +
  "titre, ou Outils puis Reconnaître pour le retrouver en le jouant.";

export function drawList() {
  const list = document.getElementById("list");
  const tab = getActiveTab();
  const source = getSource();
  const all = listTunes();
  const aside = source?.getAside?.() || { tunes: [] };
  forgetOpenScore();
  showCount(0);
  if (tab === "learn" && !all.some(({ learn }) => learn)) {
    list.replaceChildren(createMessage(NOTHING_TO_LEARN));
    return;
  }
  if (!all.length && !aside.tunes.length) {
    list.replaceChildren(createMessage(source?.getEmptyText() || NO_TUNE));
    return;
  }

  const filters = getFilters();
  const tunes = filterTunes(all, filters, tab, {
    now: Date.now(),
    matchesText: matchesQuery,
    getStyles: splitStyles,
  });
  const openCard = {};
  list.replaceChildren(
    ...createGroups(tunes, filters, tab, openCard),
    ...createAsideGroup(aside, openCard),
    ...(filters.q.trim() && tab !== "learn" && !source
      ? [createAddCard(filters.q.trim(), tunes)]
      : []),
  );
  if (source && !tunes.length && !aside.tunes.length) list.append(createMessage(NO_MATCH));
  setShownTunes(tunes.filter((tune) => !isForeign(tune)));
  drawPreviews(list);
  showCount(tunes.length);
  if (openCard.card) drawOpenScore(openCard.tune, openCard.card);
}

function showCount(count) {
  document.getElementById("lcnt").textContent = `${count} morceau${count > 1 ? "x" : ""}`;
}

/** Replié au départ : des morceaux mis de côté par l'écran qui reprend la liste. */
function createAsideGroup({ label, tunes }, openCard) {
  if (!tunes.length) return [];
  const key = `aside|${label}`;
  const isOpen = openGroups.has(key);
  const header = createGroupHeader(label, tunes.length, {
    isOpen,
    onToggle: () => toggleGroup(key),
  });
  return [header, ...(isOpen ? tunes.flatMap((tune) => createCards(tune, openCard)) : [])];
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
    header.tabIndex = 0;
    header.classList.toggle("open", isOpen);
    header.addEventListener("click", onToggle);
  } else {
    arrow.remove();
  }
  return header;
}

/** Un morceau présent dans plusieurs groupes n'est ouvert que dans le premier. */
function createCards(tune, openCard) {
  if (isSelecting()) return [isForeign(tune) ? createClosedCard(tune) : createSelectableCard(tune)];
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
