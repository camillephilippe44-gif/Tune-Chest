/** Sauvegarde en ligne automatique : au démarrage, et quand on quitte l'appli avec un envoi prévu. */
import { isBackupPlanned, uploadChanges } from "../../shared/legacy-account.js";

const START_DELAY_MS = 15000;

export function startOnlineBackups() {
  setTimeout(uploadChanges, START_DELAY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && isBackupPlanned()) uploadChanges();
  });
}

/** Demande au navigateur de ne jamais effacer les données de l'appli pour gagner de la place. */
export async function protectStorage() {
  try {
    await navigator.storage?.persist?.();
  } catch (error) {
    console.warn("Protection des données refusée", error);
  }
}
