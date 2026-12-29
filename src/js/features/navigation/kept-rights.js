/** Applis permises la dernière fois que le serveur a répondu : elles s'ouvrent aussi sans réseau. */
const STORAGE_KEY = "tc_rights";

let written = "";

export function keepRights(userId, apps) {
  const text = JSON.stringify({ u: userId, a: apps });
  if (text === written) return;
  written = text;
  try {
    localStorage.setItem(STORAGE_KEY, text);
  } catch (error) {
    console.warn("Accès non retenu", error);
  }
}

/** Vide pour un autre compte ; une connexion expirée ne ferme pas l'appli. */
export function readRights(userId) {
  try {
    const { u: keptId, a: apps } = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return apps && (!userId || userId === keptId) ? apps : [];
  } catch {
    return [];
  }
}
