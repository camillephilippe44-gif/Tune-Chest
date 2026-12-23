/** Nouvelles versions trouvées chez les amis, cherchées de temps en temps. */
import { getActiveTab, getTunes, isSignedIn, redrawTuneList } from "../../shared/legacy.js";
import { fetchFriendCatalogs } from "../../shared/legacy-tune.js";
import { findUpdates, listImported } from "./find-updates.js";

const MIN_DELAY_MS = 20 * 60 * 1000;
const TABS_WITH_TUNES = ["cat", "learn"];
const OPEN_WINDOW = '.overlay, [style*="inset:0"]';

/** Identifiant du morceau → ses nouvelles versions. */
let updates = new Map();
let lastSearch = 0;

export const getUpdates = (tune) => updates.get(String(tune.id)) || [];

export function removeUpdate(tune, update) {
  const remaining = getUpdates(tune).filter((other) => other !== update);
  if (remaining.length) updates.set(String(tune.id), remaining);
  else updates.delete(String(tune.id));
}

export async function searchUpdates() {
  if (!isSignedIn() || !navigator.onLine || Date.now() - lastSearch < MIN_DELAY_MS) return;
  const tunes = getTunes().filter((tune) => listImported(tune).length);
  if (!tunes.length) return;
  lastSearch = Date.now();
  try {
    const catalogs = await fetchFriendCatalogs();
    setUpdates(tunes, new Map(catalogs.map(({ name, tunes: theirs }) => [name, theirs])));
  } catch (error) {
    console.warn("Versions des amis illisibles", error);
  }
}

function setUpdates(tunes, catalogs) {
  const before = describe(updates);
  updates = new Map(
    tunes
      .map((tune) => [String(tune.id), findUpdates(tune, catalogs)])
      .filter(([, found]) => found.length),
  );
  const isListShown = TABS_WITH_TUNES.includes(getActiveTab());
  if (describe(updates) === before || !isListShown) return;
  if (!document.querySelector(OPEN_WINDOW)) redrawTuneList();
}

const describe = (map) =>
  JSON.stringify([...map].map(([id, found]) => [id, found.map(({ notes }) => notes)]).sort());
