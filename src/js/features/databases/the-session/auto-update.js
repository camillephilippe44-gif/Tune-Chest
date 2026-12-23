/** Mise à jour de The Session une fois par semaine, à l'ouverture de l'appli, en Wi-Fi. */
import { getActiveTab, openTab } from "../../../bridges/common.js";
import { refreshSearch } from "../search/panel.js";
import { getDiscsDate, getTunesUpdate, updateDiscs, updateTunes } from "./update.js";

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;
const CHECK_EVERY_MS = 6 * HOUR_MS;
const CONNECTION_DELAYS_MS = { change: 3000, online: 5000 };
const FREE_CONNECTIONS = ["wifi", "ethernet", "wimax"];

let isUpdating = false;
const { connection } = navigator;

/** Seul Android dit de quelle connexion il s'agit ; ailleurs, on suppose qu'elle est gratuite. */
function isFreeConnection() {
  if (!navigator.onLine || connection?.saveData) return false;
  const type = connection?.type;
  return !type || type === "unknown" || FREE_CONNECTIONS.includes(type);
}
const isOld = (date) => Date.now() - date > WEEK_MS;

/** Ne télécharge rien tant que la personne n'a pas chargé la base elle-même. */
async function updateIfOld() {
  const update = getTunesUpdate();
  if (isUpdating || !update || !isFreeConnection()) return;
  isUpdating = true;
  try {
    if (update.t && isOld(update.t)) {
      await updateTunes();
      refreshSearch();
    }
    if (isOld(getDiscsDate())) {
      await updateDiscs();
      if (getActiveTab() === "disco") openTab("disco");
    }
  } catch (error) {
    console.warn("Mise à jour de The Session remise à plus tard", error);
  } finally {
    isUpdating = false;
  }
}

export function keepUpToDate() {
  updateIfOld();
  setInterval(updateIfOld, CHECK_EVERY_MS);
  const updateAfter = (delay) => setTimeout(updateIfOld, delay);
  connection?.addEventListener?.("change", () => updateAfter(CONNECTION_DELAYS_MS.change));
  window.addEventListener("online", () => updateAfter(CONNECTION_DELAYS_MS.online));
}
