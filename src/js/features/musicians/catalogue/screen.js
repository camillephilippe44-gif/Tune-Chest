/** Catalogue d'un musicien : en-tête, puis ses morceaux, suites, grilles ou chansons. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import {
  describeError,
  getActiveTab,
  getLocale,
  getMyId,
  showScreen,
  stopPlayback,
} from "../../../bridges/common.js";
import { loadProfiles } from "../../../bridges/messages.js";
import { getInstruments, getVersionName, openConversation } from "../../../bridges/musicians.js";
import { hasGrid } from "../../../bridges/tune.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { endVisit, startVisit, visit } from "../state.js";
import { fetchCatalogue } from "../store.js";
import { createNote, render } from "../templates.js";
import { resetFilters } from "./filter-panel.js";
import { showGrids } from "./grids-view.js";
import { createComparison, indexOwnTunes } from "./own-tunes.js";
import { refreshCatalogue, watchCatalogue } from "./refresh.js";
import { quitSelection } from "./selection.js";
import { showSets } from "./sets-view.js";
import { createSharedButtons } from "./shared-buttons.js";
import { showSongs } from "./songs-view.js";
import { showTunes } from "./tunes-view.js";

const AVATAR_SIZE = 44;
const VIEWS = { tunes: showTunes, sets: showSets, grids: showGrids, songs: showSongs };
const TAB_LABELS = {
  tunes: "🎶 Morceaux",
  sets: "📑 Suites",
  grids: "🎸 Grilles",
  songs: "🎵 Chansons",
};
const DATE_FORMAT = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };

export function startCatalogue(musician) {
  startVisit(musician);
  resetFilters();
}

/** `showMusicians` redessine l'onglet : le catalogue, ou la liste une fois la visite finie. */
export async function showCatalogue(showMusicians) {
  const { musician } = visit;
  const leave = () => {
    endVisit();
    quitSelection();
    stopPlayback();
    showMusicians();
  };
  const isLoaded = Boolean(visit.catalogue);
  if (!isLoaded && !(await loadCatalogue(musician, leave))) return;
  drawCatalogue(leave);
  watchCatalogue(() => drawCatalogue(leave));
  if (isLoaded) refreshCatalogue();
}

/** Rend `false` si le catalogue n'a pas pu être lu, ou si on est parti entre-temps. */
async function loadCatalogue(musician, leave) {
  const { content, refs } = render("loading");
  refs.pseudo.textContent = `👤 ${musician.pseudo || "?"}`;
  refs.back.addEventListener("click", leave);
  showScreen(content);
  loadProfiles([musician.user_id]);
  let loaded;
  try {
    loaded = await fetchCatalogue(musician.user_id);
  } catch (error) {
    refs.message.after(createNote(describeError(error)));
    return false;
  }
  if (getActiveTab() !== "mus" || visit.musician !== musician) return false;
  Object.assign(visit, loaded);
  return true;
}

function drawCatalogue(leave) {
  const { content, refs } = render("catalogue");
  const { musician, catalogue } = visit;
  const ownTunes = indexOwnTunes();
  const isKnown = createComparison(ownTunes, catalogue)[visit.view];
  const items = listItems(catalogue);
  const redraw = () => drawCatalogue(leave);
  const showAll = () => {
    resetFilters();
    redraw();
  };
  const context = { musician, catalogue, ownTunes, isKnown, redraw, showAll };
  fillHeader(refs, musician, catalogue);
  refs.back.addEventListener("click", leave);
  fillTabs(refs, items, redraw);
  const changeShared = () => {
    visit.openTuneId = null;
    redraw();
  };
  refs.shared.append(...createSharedButtons(items[visit.view], isKnown, changeShared));
  showScreen(content);
  VIEWS[visit.view](refs.view, context);
}

/** Ce que montre chaque onglet. */
const listItems = ({ tunes, sets, songs = [] }) => ({
  tunes,
  sets,
  grids: tunes.filter(hasGrid),
  songs,
});

function fillHeader(refs, { user_id: userId, pseudo }, { at: updatedAt, av: version }) {
  refs.avatar.replaceWith(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = pseudo || "?";
  setTextOrRemove(refs.instruments, getInstruments(userId).join(", "));
  const date = updatedAt && new Date(updatedAt).toLocaleString(getLocale(), DATE_FORMAT);
  const madeWith = version ? ` · ReelMate ${getVersionName(version)}` : "";
  setTextOrRemove(refs.updated, date && `🌍 Catalogue mis à jour ${date}${madeWith}`);
  if (userId === getMyId()) refs.write.remove();
  refs.write.addEventListener("click", () => openConversation(userId, pseudo));
}

/** « 33 Morceaux », « 9 Suites »… L'onglet des chansons ne se montre que s'il y en a. */
function fillTabs({ tabs }, items, redraw) {
  for (const [view, label] of Object.entries(TAB_LABELS)) {
    if (view === "songs" && !items.songs.length) continue;
    const { tab, ...refs } = render("catalogue-tab").refs;
    refs.count.textContent = items[view].length;
    refs.label.textContent = label;
    tab.classList.toggle("on", visit.view === view);
    tab.addEventListener("click", () => {
      stopPlayback();
      quitSelection();
      visit.view = view;
      visit.openTuneId = null;
      redraw();
    });
    tabs.append(tab);
  }
}
