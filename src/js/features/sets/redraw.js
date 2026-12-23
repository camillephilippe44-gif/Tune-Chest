/** Permet à chaque partie de l'écran de faire redessiner la liste ou l'écran, sans les connaître. */
import { saveData } from "../../bridges/common.js";

const drawings = { list: () => {}, screen: () => {} };

/** `list` redessine la liste des suites ; `screen` redessine tout l'onglet. */
export const setDrawings = (functions) => Object.assign(drawings, functions);

export const redrawList = () => drawings.list();
export const redrawScreen = () => drawings.screen();

export function saveAndRedraw() {
  saveData();
  redrawList();
}
