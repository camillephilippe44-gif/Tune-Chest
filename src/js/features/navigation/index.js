/** Navigation : onglet affiché, espaces, barre du bas, menu et sous-onglets. */
import { provide, provideState } from "../../bridges/registry.js";
import { forgetDiscSearch } from "../../bridges/sets.js";
import { listScreens, prepareMusicians, quitSetSelection } from "../../bridges/screens.js";
import { stopPlayback } from "../../bridges/common.js";
import { canUseSpace } from "./access.js";
import { mountBottomBar } from "./bottom-bar.js";
import { drawNavigation } from "./draw.js";
import { mountHeader } from "./header.js";
import { closeMenu, isMenuOpen, mountMenu, toggleMenu } from "./menu.js";
import { showCurrentScreen } from "./screens.js";
import { scrollToTop } from "./scroll.js";
import { getLastTab, getShownSpace, setSpace, state } from "./state.js";
import { findTabName, listSubTabs } from "./tabs.js";

/** Change d'onglet, et repart du haut de l'écran. */
function goTo(tab) {
  prepareMusicians(tab);
  state.tab = tab;
  forgetDiscSearch();
  quitSetSelection();
  closeMenu();
  stopPlayback();
  showCurrentScreen();
  scrollToTop();
}

function goToSpace(space) {
  setSpace(space);
  goTo(getLastTab(space));
}

function openMenu(isOpen) {
  toggleMenu(isOpen);
  drawNavigation();
}

/** Bouton de la barre : un onglet, le menu, les outils ou la Communauté. */
function useBar(id) {
  if (id === "more") openMenu(!isMenuOpen());
  else if (id === "comm") openCommunity();
  else goTo(id === "tools" ? listSubTabs("tools", getShownSpace())[0][0] : id);
}

/** Rouvre la Communauté sur son dernier onglet. */
function openCommunity() {
  const { lastCommunityTab } = state;
  const tabs = listSubTabs("comm", getShownSpace()).map(([tab]) => tab);
  goTo(tabs.includes(lastCommunityTab) ? lastCommunityTab : tabs[0]);
}

mountBottomBar(useBar);
mountMenu({ onToggle: openMenu, onTab: goTo, onSpace: goToSpace });
mountHeader({
  onAppName: () => openMenu(true),
  onCommunity: (hasMessages) => (hasMessages ? goTo("inb") : openCommunity()),
  onTitleLink: goTo,
  onSubTab(tab) {
    if (tab !== state.tab) goTo(tab);
  },
});

provide({
  // Pour tous les écrans (js/bridges/common.js).
  navigation: { canUseSpace, findTabName, listScreens },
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
