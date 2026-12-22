/** Liste gardée sur l'appareil en attendant d'être envoyée au serveur. */
import { readSetting, writeSetting } from "../../shared/storage.js";

/** Rend toujours une liste, même si le contenu enregistré est abîmé. */
export function readList(key) {
  const list = readSetting(key, []);
  return Array.isArray(list) ? list : [];
}

export function writeList(key, list) {
  if (list.length) writeSetting(key, list);
  else localStorage.removeItem(key);
}
