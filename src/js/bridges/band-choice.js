/** Choix du groupe, en haut des écrans de Band qui sont hors de l'espace Groupe : Live, dictaphone. */
import { BAND, getCurrentApp } from "../shared/apps.js";
import { app } from "./registry.js";

const isInBand = () => getCurrentApp() === BAND;
/** Le groupe choisi ; rien hors de ReelMate Band, ou sans groupe. */
export const getChosenBand = () => (isInBand() ? app.bandChoice.getChosen() : undefined);

/** Met le choix du groupe en haut de `content` ; `onChange` : un autre groupe est choisi. */
export function addBandChoice(content, onChange) {
  if (!getChosenBand()) return;
  const bar = app.bandChoice.create(onChange);
  bar.classList.add("screen-band-bar");
  content.prepend(bar);
}
