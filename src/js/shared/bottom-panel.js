/**
 * Lecteur posé en bas de l'écran (liens, enregistrements) : la page et les fenêtres laissent libre sa
 * hauteur (`--zplh`), et il se place au-dessus de la barre d'onglets (`--tbh`).
 */
import { updateCssVariables } from "./dom.js";

const root = document.documentElement;

/** Suit la taille du panneau tant qu'il est dans la page. */
export function followPanelSize(panel, onResize = () => {}) {
  const tabBar = document.getElementById("tbar");
  const update = () => {
    if (!panel.isConnected) {
      observer.disconnect();
      return;
    }
    onResize();
    updateCssVariables(root, {
      "--zplh": `${panel.offsetHeight}px`,
      "--tbh": `${tabBar?.offsetHeight || 0}px`,
    });
  };
  const observer = new ResizeObserver(update);
  update();
  observer.observe(panel);
  if (tabBar) observer.observe(tabBar);
}

export const releasePanelSpace = () => updateCssVariables(root, { "--zplh": "" });
