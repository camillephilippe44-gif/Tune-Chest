/** Mémoire de la synchro : dernière version commune avec le serveur, et suppressions voulues. */
import { hasOwnAccount } from "../../shared/legacy-account.js";
import { getCurrentProfileId, STORAGE } from "../../shared/legacy-profiles.js";

const getKey = () => (hasOwnAccount() ? STORAGE.syncOf(getCurrentProfileId()) : STORAGE.sync);

/** Gardée aussi en mémoire : si le stockage est plein, la synchro marche jusqu'à la fermeture. */
let current = null;

/** `{ rev, data }`, ou `null` avant la première synchro. */
export function readBase() {
  if (current) return current;
  try {
    return JSON.parse(localStorage.getItem(getKey()) || "null");
  } catch (error) {
    console.warn("Dernière version commune illisible", error);
    return null;
  }
}

export function writeBase(base) {
  const text = base && JSON.stringify(base);
  current = text ? JSON.parse(text) : null;
  try {
    if (text) localStorage.setItem(getKey(), text);
    else localStorage.removeItem(getKey());
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}

// Morceaux supprimés par la personne : la synchro ne les prend pas pour une perte.
export function readDeletions() {
  try {
    return Number(localStorage.getItem(STORAGE.deletions)) || 0;
  } catch {
    return 0;
  }
}
export function declareDeletions(count) {
  try {
    localStorage.setItem(STORAGE.deletions, String(readDeletions() + count));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
export function forgetDeletions() {
  try {
    localStorage.removeItem(STORAGE.deletions);
  } catch (error) {
    console.warn("Stockage indisponible", error);
  }
}
