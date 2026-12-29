/** Accès déjà demandés depuis cet appareil : on ne les redemande pas à chaque ouverture. */
const STORAGE_KEY = "tc_asked";

function readRequests() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export const hasAsked = (app) => readRequests().includes(app);

export function rememberRequest(app) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...readRequests(), app]));
  } catch (error) {
    console.warn("Demande non retenue", error);
  }
}
