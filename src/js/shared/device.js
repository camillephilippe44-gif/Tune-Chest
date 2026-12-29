/** L'appareil sur lequel tourne l'appli. */

/** L'appli est ouverte depuis l'écran d'accueil, et non dans le navigateur. */
export const isInstalledApp = () =>
  Boolean(navigator.standalone || matchMedia("(display-mode: standalone)").matches);

/** Touche des raccourcis, comme elle est écrite sur le clavier. */
export const COMMAND_KEY = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform) ? "⌘" : "Ctrl";

/** iPhone ou iPad ; un iPad se présente comme un Mac, mais un Mac n'a pas d'écran tactile. */
export function isAppleMobile() {
  const { platform = "", maxTouchPoints = 0 } = navigator;
  return /iPhone|iPad|iPod/.test(platform) || (/Mac/.test(platform) && maxTouchPoints > 1);
}

/** iPhone, iPad ou Mac : Plans y est toujours installé. */
export const isAppleDevice = () => /iPhone|iPad|iPod|Mac/.test(navigator.platform);
