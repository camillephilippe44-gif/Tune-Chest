/** Onglet Ajouter : recherche dans les bases, puis les autres façons d'ajouter. */
import { createSessionCredit } from "../../shared/session-credit/session-credit.js";
import { refreshNavigation, showScreen } from "../../bridges/common.js";
import {
  getSearchText,
  mountSearch,
  openNewGrid,
  setSearchText,
  startTranscription,
} from "../../bridges/search.js";
import { openMelodyDialog } from "./melody-dialog.js";
import { openNewTuneDialog } from "./new-tune-dialog.js";
import { mountPasteForm } from "./paste-form.js";
import { canFilter, getPlaceholder, getSearchKind, setSearchKind } from "./search-kind.js";
import { render } from "./templates.js";
import { openTheSessionDialog } from "./thesession-dialog.js";

const TYPING_DELAY_MS = 250;
let areFiltersOpen = false;

export function showAddScreen() {
  const { content, refs } = render("screen");
  const getTypedTitle = () => refs.search.value.trim();

  refs.search.value = getSearchText();
  const searchPanel = mountSearch(refs, getSearchKind);
  searchWhileTyping(refs.search, searchPanel);
  mountFilters(refs, searchPanel);
  refs.credit.replaceWith(createSessionCredit());
  refs.newTune.addEventListener("click", () => openNewTuneDialog(getTypedTitle()));
  refs.newGrid.addEventListener("click", () => openNewGrid(getTypedTitle()));
  refs.theSession.addEventListener("click", openTheSessionDialog);
  refs.melody.addEventListener("click", openMelodyDialog);
  refs.recording.addEventListener("click", startTranscription);
  mountPasteForm(refs, {
    getTypedTitle,
    onAdded() {
      refreshNavigation();
      refs.search.value = "";
      setSearchText("");
    },
  });

  showScreen(content);
  searchPanel.run();
}

function searchWhileTyping(input, searchPanel) {
  let typingTimer = null;
  input.addEventListener("input", () => {
    searchPanel.closeScore();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(searchPanel.run, TYPING_DELAY_MS);
  });
}

function mountFilters(refs, searchPanel) {
  const showState = () => {
    refs.filterPanel.hidden = !areFiltersOpen;
    refs.filterButton.classList.toggle("on", areFiltersOpen);
    refs.filterButton.textContent = `⚙ Filtres ${areFiltersOpen ? "▴" : "▾"}`;
  };
  refs.filterButton.addEventListener("click", () => {
    areFiltersOpen = !areFiltersOpen;
    showState();
  });
  const showKind = () => {
    refs.search.placeholder = getPlaceholder();
    refs.filters.hidden = !canFilter();
  };
  refs.kind.value = getSearchKind();
  refs.kind.addEventListener("change", () => {
    setSearchKind(refs.kind.value);
    showKind();
    searchPanel.closeScore();
    searchPanel.run();
  });
  showKind();
  showState();
}
