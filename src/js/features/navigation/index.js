/** Navigation : onglet affiché, applis, barre du bas, menu et sous-onglets. */
import { provide, provideState } from "../../bridges/registry.js";
import { openBandChecklists, openBandNotepad } from "../../bridges/band.js";
import { forgetDiscSearch } from "../../bridges/sets.js";
import {
  listScreens,
  prepareMusicians,
  quitSetSelection,
  refreshAccessScreen,
} from "../../bridges/screens.js";
import { stopPlayback } from "../../bridges/common.js";
import { TEACHING } from "../../shared/apps.js";
import { chooseTeachingSide, isLearning } from "../../bridges/teaching.js";
import { canCreateBand, canTeach, canUseSpace, hasSeveralApps, listApps } from "./access.js";
import { rememberPlace, rememberTab } from "./back.js";
import { closeBarChoice } from "./bar-choice.js";
import { mountBottomBar } from "./bottom-bar.js";
import { drawNavigation } from "./draw.js";
import { mountHeader } from "./header.js";
import { closeMenu, isMenuOpen, mountMenu, toggleMenu } from "./menu.js";
import { showCurrentScreen } from "./screens.js";
import { scrollToTop } from "./scroll.js";
import { findOtherApp, openApp } from "./other-app.js";
import { getFirstTab, state } from "./state.js";
import {
  ACCESS_TAB,
  CHECKLISTS,
  findSubTabs,
  findTabName,
  listSubTabs,
  NOTEPAD,
  RECORDER,
  SESSIONS_TAB,
} from "./tabs.js";

/** Change d'onglet, et repart du haut de l'écran ; un onglet d'une autre appli l'ouvre. */
function goTo(tab) {
  const otherApp = findOtherApp(tab);
  if (otherApp) {
    openApp(otherApp, tab);
    return;
  }
  prepareMusicians(tab);
  state.tab = tab;
  if (findSubTabs(tab, state.space) === "media") state.mediaTab = tab;
  forgetDiscSearch();
  quitSetSelection();
  closeMenu();
  closeBarChoice();
  stopPlayback();
  showCurrentScreen();
  scrollToTop();
}

/** Onglet touché dans la navigation. */
function chooseTab(tab) {
  if (tab !== state.tab) rememberTab();
  goTo(tab);
}

function chooseApp(app) {
  if (app === state.space) openMenu(false);
  else openApp(app);
}

/** Le droit d'ouvrir Band ou Teach arrive du serveur après le premier écran, ou change. */
function refreshNavigation() {
  const wasClosed = state.tab === ACCESS_TAB;
  drawNavigation();
  if (wasClosed !== (state.tab === ACCESS_TAB)) showCurrentScreen();
  else if (wasClosed) refreshAccessScreen();
}

function openMenu(isOpen) {
  closeBarChoice();
  toggleMenu(isOpen);
  drawNavigation();
}

/** Ce qui s'ouvre par-dessus l'écran du groupe, sans être un onglet. */
const WINDOWS = { [NOTEPAD]: openBandNotepad, [CHECKLISTS]: openBandChecklists };

/** Bouton du menu : un onglet, ou une fenêtre du groupe. */
function useMenu(id) {
  if (!WINDOWS[id]) return chooseTab(id);
  openMenu(false);
  showWindow(id);
}

/** Sans groupe, l'agenda propose d'en créer un. */
function showWindow(id) {
  if (!WINDOWS[id]()) chooseTab("bda");
}

/** Bouton de la barre : un onglet, le menu, la Communauté ou une fenêtre du groupe. */
function useBar(id) {
  if (id === "more") openMenu(!isMenuOpen());
  else if (id === "comm") openCommunity();
  else if (WINDOWS[id]) showWindow(id);
  else if (id === RECORDER && state.space === TEACHING) chooseTab(state.mediaTab);
  else chooseTab(id);
}

/** Les messages et les sessions ont chacun leur accès : la Communauté s'ouvre sur les musiciens. */
const openCommunity = () => chooseTab(listSubTabs("comm", state.space)[0][0]);

mountBottomBar(useBar);
mountMenu({ onToggle: openMenu, onTab: useMenu, onApp: chooseApp });
mountHeader({
  onAppName: () => openMenu(true),
  onSessions: () => chooseTab(SESSIONS_TAB),
  onCommunity: (hasMessages) => (hasMessages ? chooseTab("inb") : openCommunity()),
  onTitleLink: chooseTab,
  onSide(side) {
    chooseTeachingSide(side);
    goTo(state.tab);
  },
  onSubTab(tab) {
    if (tab !== state.tab) chooseTab(tab);
  },
});

provide({
  // Pour tous les écrans (js/bridges/common.js).
  navigation: {
    canCreateBand,
    canTeach,
    canUseSpace,
    findTabName: (id) => findTabName(id, isLearning()),
    getFirstTab,
    hasSeveralApps,
    listApps,
    listScreens,
    rememberPlace,
  },
  drawNavigation: refreshNavigation,
  goToTab: goTo,
  showCurrentScreen,
  scrollToTop,
});

provideState({
  activeTab: {
    get: () => state.tab,
    set(tab) {
      state.tab = tab;
    },
  },
});
