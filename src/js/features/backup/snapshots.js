/**
 * Copies automatiques du catalogue, gardées dans la base de l'appareil.
 * Une copie : `{ k: date, p: profil, nt: nombre de morceaux, ns: nombre de suites, d: catalogue }`.
 */
import { readAll, replaceRecords, SNAPSHOTS } from "../../shared/database.js";
import { confirmAction, getData, notify } from "../../shared/legacy.js";
import { getCatalogueKey, getCurrentProfileId, STORAGE } from "../../shared/legacy-profiles.js";

const MIN_AGE_MS = 60 * 60 * 1000;
const MAX_SNAPSHOTS = 10;
const START_DELAY_MS = 3000;
const MAIN_PROFILE_ID = "main";

/** Copies du profil utilisé, de la plus récente à la plus ancienne. */
export async function listSnapshots() {
  try {
    const snapshots = await readAll(SNAPSHOTS);
    const profileId = getCurrentProfileId();
    return snapshots
      .filter(({ p: owner }) => (owner || MAIN_PROFILE_ID) === profileId)
      .sort((a, b) => b.k - a.k);
  } catch (error) {
    console.warn("Copies automatiques illisibles", error);
    return [];
  }
}

/** Au démarrage, puis chaque fois que l'on quitte l'appli. */
export function startSnapshots() {
  setTimeout(saveSnapshot, START_DELAY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveSnapshot();
  });
}

/** Une copie par heure au plus, et seulement si quelque chose a changé. */
async function saveSnapshot() {
  const { tunes, sets, ctx = [], sty = [] } = getData();
  if (!tunes.length) return;
  const snapshots = await listSnapshots();
  const [latest] = snapshots;
  const catalogue = JSON.stringify({ tunes, sets, ctx, sty });
  const isRecent = latest && Date.now() - latest.k < MIN_AGE_MS;
  if (isRecent || latest?.d === catalogue) return;

  const snapshot = {
    k: Date.now(),
    p: getCurrentProfileId(),
    nt: tunes.length,
    ns: sets.length,
    d: catalogue,
  };
  const oldKeys = new Set(snapshots.slice(MAX_SNAPSHOTS - 1).map(({ k: key }) => key));
  try {
    await replaceRecords(SNAPSHOTS, [snapshot], ({ k: key }) => oldKeys.has(key));
  } catch (error) {
    console.warn("Copie automatique impossible", error);
  }
}

/** Remplace le catalogue par une copie, puis recharge l'appli. */
export async function restoreSnapshot({ k: date, nt: tuneCount, ns: setCount, d: catalogue }) {
  const day = new Date(date).toLocaleString("fr-FR");
  const question =
    `Revenir à la sauvegarde du ${day} (${tuneCount} morceaux, ${setCount} suites) ?` +
    " Le catalogue actuel sera remplacé.";
  if (!(await confirmAction(question))) return;
  try {
    localStorage.setItem(STORAGE.previous, JSON.stringify(getData()));
    localStorage.setItem(getCatalogueKey(), catalogue);
  } catch {
    notify("Restauration impossible.");
    return;
  }
  location.reload();
}
