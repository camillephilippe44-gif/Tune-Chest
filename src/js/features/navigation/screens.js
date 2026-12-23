/** Affiche l'écran de l'onglet choisi, et ce qui l'accompagne. */
import {
  drawScreen,
  leaveScreen,
  showDraftCard,
  showInboxBanner,
  showInvitation,
  showLearningBanner,
  showSelectionBar,
} from "../../shared/legacy-screens.js";
import { getScreenRoot } from "../../shared/legacy.js";
import { countUse } from "../../shared/legacy-usage.js";
import { drawNavigation } from "./draw.js";
import { rememberSubTab, state } from "./state.js";
import { findSubTabs, getMarkedTab } from "./tabs.js";

/** Écrans où l'on reprend une partition laissée en cours d'écriture. */
const DRAFT_TABS = ["cat", "add", "rec"];

export function showCurrentScreen() {
  countUse(`t:${state.tab}`);
  leaveScreen(state.tab);
  getScreenRoot().classList.toggle("onlyed", state.tab === "newset");
  const group = findSubTabs(state.tab);
  // Un écran ouvert depuis une liste (session, concert) n'est pas un sous-onglet.
  if (group && group !== "add" && getMarkedTab(state.tab) === state.tab) {
    rememberSubTab(group, state.tab);
  }
  drawNavigation();
  drawScreen(state.tab);
  if (DRAFT_TABS.includes(state.tab)) showDraftCard();
  if (state.tab === "cat") showInvitation();
  showInboxBanner();
  if (state.tab === "learn") showLearningBanner();
  showSelectionBar();
}
