/** L'appareil sur lequel tourne l'appli. */

/** L'appli est ouverte depuis l'écran d'accueil, et non dans le navigateur. */
export const isInstalledApp = () =>
  Boolean(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
