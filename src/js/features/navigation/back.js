/** « ‹ Retour » : ramène à l'endroit quitté en touchant un lien vers un autre écran. */
import { getBandView, updateBandView } from "../../bridges/band.js";
import { getFilters, getOpenTuneId, setOpenTuneId } from "../../bridges/catalog.js";
import { displayTitle, findTune, stopPlayback, translate } from "../../bridges/common.js";
import { getConversation, setConversation } from "../../bridges/messages.js";
import { quitSetSelection } from "../../bridges/screens.js";
import { isLearning } from "../../bridges/teaching.js";
import { findTopWindow } from "../../shared/keyboard.js";
import { restoreScroll } from "../../shared/restore-scroll.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { closeMenu, isMenuOpen } from "./menu.js";
import { showCurrentScreen } from "./screens.js";
import { state } from "./state.js";
import { findTabName, getMarkedTab } from "./tabs.js";
import { render } from "./templates.js";
import { createTrail } from "./trail.js";

const TUNE_TABS = ["cat", "learn"];

const trail = createBrowserTrail();

function createBrowserTrail() {
  const created = createTrail({ history, restore: showPlace });
  addEventListener("popstate", ({ state: found }) => {
    // Un lien reçu change aussi l'adresse : ce n'est pas un retour.
    if (location.hash) return;
    if (!closeWhatIsOpen()) created.follow(found);
    else if (created.getLast()) created.keepPlace();
  });
  return created;
}

/** Avant de sauter vers un autre écran : le bouton « ‹ Retour » y sera montré. */
export const rememberPlace = () => trail.remember({ ...readPlace(), isJump: true });
/** Avant de changer d'onglet : seul le retour du téléphone y ramène. */
export const rememberTab = () => trail.remember(readPlace());

function readPlace() {
  return {
    tab: state.tab,
    scroll: Math.round(window.scrollY),
    openTuneId: getOpenTuneId(),
    filters: { ...getFilters() },
    conversation: getConversation(),
    bandView: { ...getBandView() },
    name: getPlaceName(),
  };
}

/** Morceau ouvert, musicien à qui l'on écrit, ou nom de l'écran. */
function getPlaceName() {
  const { tab } = state;
  const tune = TUNE_TABS.includes(tab) && getOpenTuneId() && findTune(getOpenTuneId());
  if (tune) return displayTitle(tune.title);
  if (tab === "inb" && getConversation()?.p) return getConversation().p;
  return translate(findTabName(getMarkedTab(tab), isLearning()) || "").replace(/^\S+\s/, "");
}

function showPlace(place) {
  stopPlayback();
  quitSetSelection();
  closeMenu();
  state.tab = place.tab;
  setOpenTuneId(place.openTuneId);
  Object.assign(getFilters(), place.filters);
  setConversation(place.conversation);
  updateBandView(place.bandView);
  showCurrentScreen();
  window.scrollTo(0, place.scroll);
  restoreScroll(place.scroll);
}

/** Le retour du téléphone ferme d'abord la fenêtre ouverte ; rend `true` s'il y en avait une. */
function closeWhatIsOpen() {
  const opened = findTopWindow();
  if (!opened && !isMenuOpen()) return false;
  const key = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  (opened || document.body).dispatchEvent(key);
  return true;
}

/** Le bouton n'est montré que sur l'écran où l'on est arrivé. */
export function drawBack() {
  const holder = document.getElementById("back");
  // Juste après une publication, la page peut être l'ancienne, sans cette place.
  if (!holder) return;
  const place = trail.getLast();
  if (place?.isJump) place.arrivalTab ??= state.tab;
  if (!place?.isJump || place.arrivalTab !== state.tab) {
    holder.replaceChildren();
    return;
  }
  const { button, name } = render("back").refs;
  setTextOrRemove(name, place.name);
  button.addEventListener("click", trail.goBack);
  holder.replaceChildren(button);
}
