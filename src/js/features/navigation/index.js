/** Navigation : onglet affiché, espaces, barre du bas, menu et sous-onglets. */
import { provide, provideState } from "../../bridges/registry.js";
import { openBandChecklists, openBandNotepad } from "../../bridges/band.js";
import { forgetDiscSearch } from "../../bridges/sets.js";
import { listScreens, prepareMusicians, quitSetSelection } from "../../bridges/screens.js";
import { stopPlayback } from "../../bridges/common.js";
import { canCreateBand, canUseSpace } from "./access.js";
import { rememberPlace, rememberTab } from "./back.js";
import { closeBarChoice } from "./bar-choice.js";
import { mountBottomBar } from "./bottom-bar.js";
import { drawNavigation } from "./draw.js";
import { mountHeader } from "./header.js";
import { closeMenu, isMenuOpen, mountMenu, toggleMenu } from "./menu.js";
import { showCurrentScreen } from "./screens.js";
import { scrollToTop } from "./scroll.js";
import { getLastTab, getShownSpace, setSpace, state } from "./state.js";
import { CHECKLISTS, findTabName, listSubTabs, NOTEPAD, SESSIONS_TAB } from "./tabs.js";

/** Change d'onglet, et repart du haut de l'écran. */
function goTo(tab) {
  prepareMusicians(tab);
  state.tab = tab;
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

function chooseSpace(space) {
  rememberTab();
  setSpace(space);
  goTo(getLastTab(space));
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
  else chooseTab(id);
}

/** Les messages et les sessions ont chacun leur accès : la Communauté s'ouvre sur les musiciens. */
const openCommunity = () => chooseTab(listSubTabs("comm", getShownSpace())[0][0]);

mountBottomBar(useBar);
mountMenu({ onToggle: openMenu, onTab: useMenu, onSpace: chooseSpace });
mountHeader({
  onAppName: () => openMenu(true),
  onSessions: () => chooseTab(SESSIONS_TAB),
  onCommunity: (hasMessages) => (hasMessages ? chooseTab("inb") : openCommunity()),
  onTitleLink: chooseTab,
  onSubTab(tab) {
    if (tab !== state.tab) chooseTab(tab);
  },
});

provide({
  // Pour tous les écrans (js/bridges/common.js).
  navigation: { canCreateBand, canUseSpace, findTabName, listScreens, rememberPlace },
  drawNavigation,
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
  activeSpace: {
    get: () => state.space,
    set(space) {
      state.space = space;
    },
  },
});
