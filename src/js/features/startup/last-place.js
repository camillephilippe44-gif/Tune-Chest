/** Après une mise à jour ou un rechargement, on revient là où on était. */
import { getFilters, getOpenTuneId, setOpenTuneId } from "../../bridges/catalog.js";
import { getCurrentProfileId } from "../../bridges/profiles.js";
import { getOpenSections } from "../../bridges/startup.js";
import { getActiveTab } from "../../bridges/common.js";
import { getCurrentApp } from "../../shared/apps.js";
import { restoreScroll } from "../../shared/restore-scroll.js";

const STORAGE_KEY = "tc_resume";
const MAX_AGE_MS = 10 * 60 * 1000;
/** Appelle `show(tab)`, avec l'onglet quitté s'il y en a un de récent. */
export function restorePlace(show) {
  const place = readPlace();
  if (!place) {
    show();
    return;
  }
  const { links, versions } = getOpenSections();
  if (place.open != null) setOpenTuneId(place.open);
  if (place.q) getFilters().q = place.q;
  place.lz?.forEach((id) => links.add(id));
  place.vz?.forEach((id) => versions.add(id));
  show(place.tab);
  if (place.y) restoreScroll(place.y);
}

function readPlace() {
  try {
    const place = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    sessionStorage.removeItem(STORAGE_KEY);
    const isRecent = place && Date.now() - place.t < MAX_AGE_MS;
    const isHere = place?.p === getCurrentProfileId() && place.app === getCurrentApp();
    return isRecent && isHere ? place : null;
  } catch {
    return null;
  }
}

export function savePlaceOnExit() {
  addEventListener("pagehide", () => {
    const { links, versions } = getOpenSections();
    const place = {
      t: Date.now(),
      app: getCurrentApp(),
      p: getCurrentProfileId(),
      tab: getActiveTab(),
      open: getOpenTuneId(),
      y: Math.round(window.scrollY),
      q: getFilters().q || "",
      lz: [...links],
      vz: [...versions],
    };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(place));
    } catch (error) {
      console.warn("Position non retenue", error);
    }
  });
}
