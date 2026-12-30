/** Où l'on se trouve : l'onglet affiché, et le dernier de chaque appli, retrouvé d'une fois à l'autre. */
import { BAND, getCurrentApp, SESSION, TEACHING } from "../../shared/apps.js";
import { findSpace, RECORDER } from "./tabs.js";

const FIRST_TABS = { [SESSION]: "cat", [BAND]: "bda", [TEACHING]: "crs" };
const STORAGE_KEY = "tc_spl";

function readLastTabs() {
  try {
    return { ...FIRST_TABS, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch {
    return { ...FIRST_TABS };
  }
}

/**
 * `space` : l'appli ouverte ; elle ne change pas tant que la page est là. `mediaTab` : dans Teach, le
 * dernier côté ouvert du dictaphone, audio ou vidéo.
 */
export const state = { tab: "cat", space: getCurrentApp(), mediaTab: RECORDER };

/** ReelMate s'ouvre sur Mes morceaux ; Band et Teach, là où l'on en était. */
export const getFirstTab = () =>
  state.space === SESSION ? FIRST_TABS[SESSION] : readLastTabs()[state.space];

/** Retient l'onglet affiché, s'il est propre à l'appli ouverte. */
export function rememberLastTab() {
  if (state.space === SESSION || findSpace(state.tab, state.space) !== state.space) return;
  const lastTabs = readLastTabs();
  if (lastTabs[state.space] === state.tab) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...lastTabs, [state.space]: state.tab }));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
