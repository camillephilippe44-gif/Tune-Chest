/** L'appareil sur lequel tourne l'appli. */

/** L'appli est ouverte depuis l'écran d'accueil, et non dans le navigateur. */
export const isInstalledApp = () =>
  Boolean(navigator.standalone || matchMedia("(display-mode: standalone)").matches);

/** Touche des raccourcis, comme elle est écrite sur le clavier. */
export const COMMAND_KEY = /Mac|iPhone|iPad/.test(globalThis.navigator?.platform) ? "⌘" : "Ctrl";
