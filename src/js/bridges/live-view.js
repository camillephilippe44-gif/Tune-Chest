/** « Ce que je vois dans le Live » (js/features/live-view/) : le contenu d'un titre, et son choix. */
import { app } from "./registry.js";

// Ce que les autres écrans lui demandent
/**
 * Contenu d'un titre dans le Live. `title` : `{ item, setlist }` ; `options` : `{ isFixedWidth,
 * redraw }`.
 */
export const createLiveContent = (title, options) => app.liveView.createContent(title, options);
/** Une fois à l'écran : `notesSize`, la taille voulue des partitions. */
export const drawLiveScores = (page, notesSize) => app.liveView.drawScores(page, notesSize);
/** Premières mesures d'un morceau, dessinées avec la page (céilí). */
export const createLiveOpening = (abc) => app.liveView.createScore(abc, { isOpening: true });
/** Garde seulement leur place, à cette taille : pour chercher la bonne. */
export const reserveLiveScores = (page, notesSize) => app.liveView.reserveScores(page, notesSize);
/** Mes choix pour un titre, à poser sur sa page ; `onChange` suit chaque changement. */
export const createLiveChoice = (title, onChange) => app.liveView.createChoice(title, onChange);
/** Les mêmes, dans une fenêtre, pendant le Live. */
export const openLiveChoice = (title, onChange) => app.liveView.openChoice(title, onChange);
/** Mon réglage de départ : sur l'onglet Live, et en préparant le Live. */
export const createLiveDefaults = () => app.liveView.createDefaults();
export const createLiveDefaultKinds = () => app.liveView.createDefaultKinds();

// Ce que lui-même demande aux autres
export {
  createCellGrid,
  createSetSheet,
  createSheetPreview,
  drawSheetScores,
  getSetCapoShift,
  getSongParts,
  isGridFilled,
  openMySheet,
  renderPlayableScore,
} from "./practice.js";
export { convertCellGrid, getCapoShift, hasCellGrid } from "./sheet.js";
export { openFreeSheet } from "./band.js";
export { fitGrids } from "./setlists.js";
export { confirmAction, displayTitle, saveData, translate } from "./common.js";

/** Ce qu'il y a à montrer pour un titre (js/features/practice/material.js). */
export const readMaterial = (title) => app.titleMaterial.read(title);
export const listMaterialParts = (material, key) => app.titleMaterial.listParts(material, key);
export const listCapos = (material) => app.titleMaterial.listCapos(material);
/** Parties d'une grille : leurs noms, et la feuille avec celles que l'on veut. */
export const listSheetPieces = (sheet) => app.listSheetPieces(sheet);
export const takeSheetPieces = (sheet, names) => app.takeSheetPieces(sheet, names);
