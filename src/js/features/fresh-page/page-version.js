/** Calculs de la page à jour (aucun accès à l'écran, testés par tests/unit/fresh-page.test.mjs). */

/** Paramètre d'adresse qui oblige GitHub Pages à donner la page actuelle, et non une copie gardée. */
export const RELOAD_PARAMETER = "maj";

/** Délai avant un nouvel essai : évite de recharger en boucle si un fichier manque vraiment. */
const RETRY_DELAY_MS = 10 * 60 * 1000;

/** `APPV="tc-v612",APPL="6.9 β32"` → `tc-v612` ; vide si la page n'annonce pas de version. */
export function readVersion(text) {
  const match = /APPV="(tc-v\d+)"/.exec(text || "");
  return match ? match[1] : "";
}

export function canRetry(lastReload, now) {
  return !lastReload || now - lastReload > RETRY_DELAY_MS;
}

export function withReloadMark(address, now) {
  const url = new URL(address);
  url.searchParams.set(RELOAD_PARAMETER, now);
  return url.href;
}

export function withoutReloadMark(address) {
  const url = new URL(address);
  if (!url.searchParams.has(RELOAD_PARAMETER)) return address;
  url.searchParams.delete(RELOAD_PARAMETER);
  return url.href;
}
