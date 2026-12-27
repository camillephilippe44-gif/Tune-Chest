/** Ce que l'appareil sait faire pour garder l'écran allumé. */

/** Avant iOS 18.4, une appli de l'écran d'accueil obtient le verrou de veille, mais sans effet. */
const FIRST_RELIABLE_IOS = 18.4;

/**
 * Vrai si seule une vidéo garde l'écran allumé. `device` : `{ userAgent, isInstalled,
 * isTouchMac, hasWakeLock, hasCookieStore }`.
 */
export function needsVideo(device) {
  const isApple = /iPhone|iPad|iPod/.test(device.userAgent) || device.isTouchMac;
  if (!isApple) return false;
  if (!device.hasWakeLock) return true;
  return device.isInstalled && !isReliable(device);
}

function isReliable({ userAgent, hasCookieStore }) {
  const version = userAgent.match(/ OS (\d+)_(\d+)/);
  // L'iPad se présente comme un Mac, sans version d'iOS : `cookieStore` est arrivé avec la 18.4.
  if (!version) return hasCookieStore;
  return Number(`${version[1]}.${version[2]}`) >= FIRST_RELIABLE_IOS;
}

export const readDevice = () => ({
  userAgent: navigator.userAgent,
  isInstalled: Boolean(navigator.standalone),
  isTouchMac: /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1,
  hasWakeLock: Boolean(navigator.wakeLock),
  hasCookieStore: "cookieStore" in window,
});
