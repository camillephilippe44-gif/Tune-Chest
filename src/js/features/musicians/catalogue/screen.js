/** Catalogue d'un musicien : en-tête, puis ses morceaux, suites, grilles ou chansons. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import {
  describeError,
  getActiveTab,
  getLocale,
  getMyId,
  showScreen,
  stopPlayback,
} from "../../../shared/legacy.js";
import { loadProfiles } from "../../../shared/legacy-messages.js";
import {
  getInstruments,
  getVersionName,
  openConversation,
} from "../../../shared/legacy-musicians.js";
import { hasGrid } from "../../../shared/legacy-tune.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { endVisit, startVisit, visit } from "../state.js";
import { fetchCatalogue } from "../store.js";
import { createNote, render } from "../templates.js";
import { filters, resetFilters, toggleSharedFilter } from "./filter-panel.js";
import { showGrids } from "./grids-view.js";
import { findKnownTune, indexOwnTunes } from "./own-tunes.js";
import { quitSelection } from "./selection.js";
import { showSets } from "./sets-view.js";
import { showSongs } from "./songs-view.js";
import { showTunes } from "./tunes-view.js";

const AVATAR_SIZE = 44;
const VIEWS = { tunes: showTunes, sets: showSets, grids: showGrids, songs: showSongs };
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
  if (!visit.catalogue && !(await loadCatalogue(musician, leave))) return;
  drawCatalogue(leave);
}

/** Rend `false` si le catalogue n'a pas pu être lu, ou si on est parti entre-temps. */
async function loadCatalogue(musician, leave) {
  const { content, refs } = render("loading");
  refs.pseudo.textContent = `👤 ${musician.pseudo || "?"}`;
  refs.back.addEventListener("click", leave);
  showScreen(content);
  loadProfiles([musician.user_id]);
  let catalogue;
  try {
    catalogue = await fetchCatalogue(musician.user_id);
  } catch (error) {
    refs.message.after(createNote(describeError(error)));
    return false;
  }
  if (getActiveTab() !== "mus" || visit.musician !== musician) return false;
  visit.catalogue = catalogue;
  // S'il a validé des versions, on montre d'abord celles-là.
  filters.validated = catalogue.tunes.some((tune) => tune.fin);
  return true;
}

function drawCatalogue(leave) {
  const { content, refs } = render("catalogue");
  const { musician, catalogue } = visit;
  const context = { musician, catalogue, ownTunes: indexOwnTunes() };
  context.redraw = () => drawCatalogue(leave);
  context.changeView = (view) => {
    visit.view = view;
    visit.openTuneId = null;
    context.redraw();
  };
  fillHeader(refs, musician, catalogue);
  refs.back.addEventListener("click", leave);
  fillShortcuts(refs, context);
  fillTabs(refs, context);
  showScreen(content);
  VIEWS[visit.view](refs.view, context);
}

function fillHeader(refs, { user_id: userId, pseudo }, catalogue) {
  const { tunes, sets, at: updatedAt, av: version } = catalogue;
  const counts = [`${tunes.length} morceaux`, `${sets.length} suites`];
  const instruments = getInstruments(userId);
  refs.avatar.replaceWith(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = pseudo || "?";
  if (instruments.length) counts.push(instruments.join(", "));
  refs.counts.textContent = counts.join(" · ");
  const date = updatedAt && new Date(updatedAt).toLocaleString(getLocale(), DATE_FORMAT);
  const madeWith = version ? ` · ReelMate ${getVersionName(version)}` : "";
  setTextOrRemove(refs.updated, date && `🌍 Catalogue mis à jour ${date}${madeWith}`);
  if (userId === getMyId()) refs.write.remove();
  refs.write.addEventListener("click", () => openConversation(userId, pseudo));
}

/** « N versions validées », « N en commun », « N que tu n'as pas ». */
function fillShortcuts(refs, { musician, catalogue, ownTunes, changeView }) {
  const { tunes } = catalogue;
  const validatedCount = tunes.filter((tune) => tune.fin).length;
  const sharedCount = tunes.filter((tune) => findKnownTune(ownTunes, tune)).length;
  const plural = validatedCount > 1 ? "s" : "";
  refs.validated.textContent = `✅ ${validatedCount} version${plural} validée${plural}`;
  const owner = musician.pseudo || "ce musicien";
  refs.validated.title = `Seulement les versions que ${owner} a validées`;
  refs.validated.classList.toggle("p", filters.validated);
  refs.validated.addEventListener("click", () => {
    filters.validated = !filters.validated;
    changeView("tunes");
  });
  if (!validatedCount) refs.validated.remove();
  refs.shared.textContent = `🤝 ${sharedCount} en commun`;
  refs.missing.textContent = `✨ ${tunes.length - sharedCount} que tu n’as pas`;
  for (const [button, value] of [
    [refs.shared, "com"],
    [refs.missing, "new"],
  ]) {
    button.classList.toggle("p", filters.shared === value);
    button.addEventListener("click", () => {
      toggleSharedFilter(value);
      changeView("tunes");
    });
  }
}

function fillTabs(refs, { catalogue, changeView }) {
  const { tunes, sets, songs = [] } = catalogue;
  const tabs = {
    tunes: "🎶 Morceaux",
    sets: `📑 Suites (${sets.length})`,
    grids: `🎸 Grilles (${tunes.filter(hasGrid).length})`,
    songs: songs.length ? `🎵 Chansons (${songs.length})` : "",
  };
  for (const [view, label] of Object.entries(tabs)) {
    if (!label) continue;
    const button = document.createElement("button");
    button.textContent = label;
    button.classList.toggle("on", visit.view === view);
    button.addEventListener("click", () => {
      stopPlayback();
      changeView(view);
    });
    refs.tabs.append(button);
  }
}
