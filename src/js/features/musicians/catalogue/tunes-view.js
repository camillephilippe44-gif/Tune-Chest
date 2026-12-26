/** Morceaux d'un musicien : recherche, filtres, groupes et cartes. */
import { setCssVariables } from "../../../shared/dom.js";
import { confirmAction, normalizeTitle, stopPlayback } from "../../../bridges/common.js";
import { describeMusician } from "../../../bridges/messages.js";
import { getRhythmColor, rankRhythm } from "../../../bridges/tune.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { render } from "../templates.js";
import { describeLevel } from "./filter-choices.js";
import { fillFilterPanel, filters } from "./filter-panel.js";
import { filterTunes, groupTunes, isSearching, sortTunes, UNKNOWN } from "./filters.js";
import { findOwnTune } from "./own-tunes.js";
import { drawPreviews } from "./previews.js";
import { drawSelectionBar, isSelecting, toggleSelecting } from "./selection.js";
import { createEmptyList } from "./shared-buttons.js";
import { createTuneCard } from "./tune-card.js";

export function showTunes(container, context) {
  const { content, refs } = render("tunes");
  const drawList = () => {
    refs.list.replaceChildren(createList({ ...context, drawList }));
    drawPreviews(refs.list);
  };
  const onChange = () => {
    visit.openTuneId = null;
    drawList();
  };
  refs.search.value = filters.query;
  refs.search.addEventListener("input", () => {
    filters.query = refs.search.value;
    onChange();
  });
  const redraw = () => {
    visit.openTuneId = null;
    context.redraw();
  };
  fillFilterPanel(refs, context.catalogue.tunes, { onChange, redraw });
  container.append(content);
  drawList();
}

function createList(context) {
  const { catalogue, ownTunes, musician, isKnown, showAll } = context;
  /** Ce qu'on peut ajouter : une partition, et un titre qu'on n'a pas du tout. */
  const isAddable = (tune) => Boolean(tune.abc) && !findOwnTune(ownTunes, tune);
  const query = normalizeTitle(filters.query);
  const shown = filterTunes(
    catalogue.tunes,
    { ...filters, query },
    { matchesQuery: (title) => normalizeTitle(title).includes(query), isKnown, now: Date.now() },
  );
  const content = document.createDocumentFragment();
  if (shown.length) {
    content.append(createToolbar(shown.length, shown.filter(isAddable), context));
    const groups = groupTunes(shown, filters.groupBy, { rankRhythm, describeLevel, isKnown });
    for (const group of groups) content.append(createGroup(group, context));
  } else {
    content.append(createEmptyList("Aucun morceau ne correspond.", showAll));
  }
  drawSelectionBar({
    musician,
    tunes: catalogue.tunes,
    selectable: shown.filter(isAddable),
    onQuit: context.drawList,
  });
  return content;
}

function createToolbar(count, addable, { musician, drawList }) {
  const { content, refs } = render("tunes-toolbar");
  refs.count.textContent = `${count} morceau${count > 1 ? "x" : ""}`;
  refs.importAll.textContent = `📥 Tout importer (${addable.length})`;
  refs.importAll.addEventListener("click", () => importAll(addable, musician));
  if (addable.length < 2 || isSelecting()) refs.importAll.remove();
  refs.select.textContent = isSelecting() ? "✓ Terminer" : "☑ Sélectionner";
  refs.select.classList.toggle("on", isSelecting());
  refs.select.addEventListener("click", () => {
    toggleSelecting();
    visit.openTuneId = null;
    stopPlayback();
    drawList();
  });
  return content;
}

async function importAll(tunes, { user_id: userId, pseudo }) {
  const owner = describeMusician(userId, pseudo);
  const question = `Importer les ${tunes.length} morceaux de ${owner}`;
  const reassurance = "Les morceaux que tu as déjà ne sont pas touchés.";
  if (await confirmAction(`${question} que tu n’as pas encore ?\n\n${reassurance}`)) {
    importTunes(tunes, [], owner);
  }
}

function createGroup({ label, tunes }, context) {
  const { content, refs } = render("tunes-group");
  const canFold = Boolean(filters.groupBy) && !isSearching(filters);
  const id = `${filters.groupBy}|${label}`;
  const isOpen = !canFold || visit.openGroups.has(id);
  refs.label.textContent = label === UNKNOWN ? "Rythme non précisé" : label;
  refs.count.textContent = tunes.length;
  if (filters.groupBy === "rhythm") {
    setCssVariables(refs.header, { "--rc": getRhythmColor(label) });
  }
  if (canFold) {
    refs.header.classList.add("t");
    refs.header.classList.toggle("open", isOpen);
    refs.header.addEventListener("click", () => {
      if (!visit.openGroups.delete(id)) visit.openGroups.add(id);
      context.drawList();
    });
  } else {
    refs.arrow.remove();
  }
  if (isOpen) {
    const sorted = sortTunes(tunes, filters.sortBy, compareTitles);
    content.append(...sorted.map((tune) => createTuneCard(tune, context)));
  }
  return content;
}

const compareTitles = (a, b) => normalizeTitle(a.title).localeCompare(normalizeTitle(b.title));
