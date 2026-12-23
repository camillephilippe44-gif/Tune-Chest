/** Après une mise à jour ou un rechargement, on revient là où on était. */
import { getFilters, getOpenTuneId, setOpenTuneId } from "../../shared/legacy-catalog.js";
import { getCurrentProfileId } from "../../shared/legacy-profiles.js";
import { getOpenSections } from "../../shared/legacy-startup.js";
import { getActiveTab } from "../../shared/legacy.js";

const STORAGE_KEY = "tc_resume";
const MAX_AGE_MS = 10 * 60 * 1000;
/** L'écran grandit pendant qu'il se remplit : la position est reprise plusieurs fois. */
const SCROLL_DELAYS_MS = [60, 400, 1200];
const SCROLL_TOLERANCE = 40;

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
    return isRecent && place.p === getCurrentProfileId() ? place : null;
  } catch {
    return null;
  }
}

function restoreScroll(top) {
  let isUserScrolling = false;
  const stop = () => (isUserScrolling = true);
  addEventListener("touchstart", stop, { once: true, passive: true });
  addEventListener("wheel", stop, { once: true, passive: true });
  for (const delay of SCROLL_DELAYS_MS) {
    setTimeout(() => {
      const isAway = Math.abs(window.scrollY - top) > SCROLL_TOLERANCE;
      if (isAway && !isUserScrolling) window.scrollTo(0, top);
    }, delay);
  }
}

export function savePlaceOnExit() {
  addEventListener("pagehide", () => {
    const { links, versions } = getOpenSections();
    const place = {
      t: Date.now(),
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
