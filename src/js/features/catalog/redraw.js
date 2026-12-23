/** Permet à chaque partie d'une carte de faire redessiner la liste, sans connaître celle-ci. */
import { refreshNavigation, saveData } from "../../bridges/common.js";

const drawings = { list: () => {}, screen: () => {} };

/** `list` redessine la liste ; `screen` redessine aussi la recherche et les filtres. */
export const setDrawings = (functions) => Object.assign(drawings, functions);

export const redrawList = () => drawings.list();
export const redrawScreen = () => drawings.screen();

/** Après un changement : enregistre, met à jour les compteurs des onglets et la liste. */
export function saveAndRedraw() {
  saveData();
  refreshNavigation();
  redrawList();
}
