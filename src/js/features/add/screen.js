/** Onglet Ajouter : recherche dans les bases, puis les autres façons d'ajouter. */
import { refreshNavigation, setTempo, showScreen } from "../../shared/legacy.js";
import {
  closeSearchPreview,
  drawSearchFilters,
  forgetRecognitionPreview,
  getSearchText,
  handleResultClick,
  openNewGrid,
  runSearch,
  setSearchText,
  startTranscription,
} from "../../shared/legacy-search.js";
import { openMelodyDialog } from "./melody-dialog.js";
import { openNewTuneDialog } from "./new-tune-dialog.js";
import { mountPasteForm } from "./paste-form.js";
import { canFilter, getPlaceholder, getSearchKind, setSearchKind } from "./search-kind.js";
import { render } from "./templates.js";
import { openTheSessionDialog } from "./thesession-dialog.js";

const TYPING_DELAY_MS = 250;
let areFiltersOpen = false;

export function showAddScreen() {
  forgetRecognitionPreview();
  const { content, refs } = render("screen");
  const getTypedTitle = () => refs.search.value.trim();

  refs.search.value = getSearchText();
  mountSearch(refs);
  mountFilters(refs);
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
  drawSearchFilters();
  runSearch();
}

function mountSearch(refs) {
  let typingTimer = null;
  refs.search.addEventListener("input", () => {
    closeSearchPreview();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(runSearch, TYPING_DELAY_MS);
  });
  refs.results.addEventListener("click", handleResultClick);
  refs.results.addEventListener("input", (event) => {
    if (event.target.type === "range") setTempo(event.target.value);
  });
}

function mountFilters(refs) {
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
    refs.tuneFilters.classList.toggle("add-no-filter", !canFilter());
  };
  refs.kind.value = getSearchKind();
  refs.kind.addEventListener("change", () => {
    setSearchKind(refs.kind.value);
    showKind();
    refs.discs.dataset.ex = "";
    closeSearchPreview();
    runSearch();
  });
  showKind();
  showState();
}
