/** Navigation : onglet affiché, espaces, barre du bas, menu et sous-onglets. */
import { forgetDiscSearch } from "../../shared/legacy-sets.js";
import { listScreens, prepareMusicians, quitSetSelection } from "../../shared/legacy-screens.js";
import { exposeStateToLegacy, exposeToLegacy, stopPlayback } from "../../shared/legacy.js";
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

/** Bouton de la barre : un onglet, le menu, ou un groupe rouvert sur son dernier sous-onglet. */
function useBar(id) {
  if (id === "more") {
    openMenu(!isMenuOpen());
    return;
  }
  const lastSubTab = state.lastSubTabs[id];
  if (!lastSubTab) {
    goTo(id);
    return;
  }
  const subTabs = listSubTabs(id, getShownSpace()).map(([tab]) => tab);
  goTo(subTabs.includes(lastSubTab) ? lastSubTab : subTabs[0]);
}

mountBottomBar(useBar);
mountMenu({ onToggle: openMenu, onTab: goTo, onSpace: goToSpace });
mountHeader({
  onAppName: () => openMenu(true),
  onMessages: () => goTo("inb"),
  onSubTab(tab) {
    if (tab !== state.tab) goTo(tab);
  },
});

exposeToLegacy({
  // Pour tous les écrans, par le pont js/shared/legacy.js.
  Navigation: { canUseSpace, findTabName, listScreens },
  nav: drawNavigation,
  navGo: goTo,
  show: showCurrentScreen,
  topScroll: scrollToTop,
});

exposeStateToLegacy({
  tab: {
    get: () => state.tab,
    set(tab) {
      state.tab = tab;
    },
  },
  SPACE: {
    get: () => state.space,
    set(space) {
      state.space = space;
    },
  },
});
