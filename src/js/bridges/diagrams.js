/** Diagrammes d'accords (js/features/diagrams/) et leurs réglages. */
import { app } from "./registry.js";
import { toElement } from "./common.js";
import { getOpenStrings, isInstrument, readFrets, writeFrets } from "./chords.js";

/** Partie gardée d'un petit diagramme : le manche, et les cordes à vide ou étouffées. */
const SMALL_LEFT = 2;
const SMALL_RIGHT = 5;
const SMALL_TOP = 15;
const SMALL_HEIGHT = 63;

// Où montrer les diagrammes d'une grille
export const NO_DIAGRAM = "0";
export const DIAGRAMS_ON_TOP = "1";
export const DIAGRAMS_ON_BARS = "2";
export const getDiagramPlace = () => app.diagramPlace;
export function setDiagramPlace(place) {
  app.diagramPlace = place;
  app.saveDiagramSettings();
}
/** Grille libre : en haut, ou pas du tout. */
export const areDiagramsShown = () => getDiagramPlace() !== NO_DIAGRAM;
export const toggleDiagrams = () =>
  setDiagramPlace(areDiagramsShown() ? NO_DIAGRAM : DIAGRAMS_ON_TOP);

export const getInstrument = () => app.diagramInstrument;
export function setInstrument(instrument) {
  if (!isInstrument(instrument)) return;
  app.diagramInstrument = instrument;
  app.saveDiagramSettings();
}
export const createInstrumentSelect = () =>
  toElement(app.createInstrumentSelect()).firstElementChild;

/** Position de l'accord sur l'instrument choisi, en texte ; vide si aucune n'est connue. */
export function findPosition(sheet, chord) {
  const frets = app.pickDiagram(sheet, chord);
  return frets ? writeFrets(frets) : "";
}
export function createDiagram({ n: chord, f: position, t: instrument }) {
  const frets = isInstrument(instrument) && readDiagramFrets(position, instrument);
  return frets ? toElement(app.drawDiagram(chord, frets)) : null;
}
/** Le manche seul, sans nom ni doigts, à poser près du nom de l'accord ; `null` si inconnu. */
export function createSmallDiagram(sheet, chord) {
  const frets = app.pickDiagram(sheet, chord);
  if (!frets) return null;
  const diagram = toElement(app.drawDiagram(chord, frets)).firstElementChild;
  for (const text of diagram.querySelectorAll("text")) {
    const y = Number(text.getAttribute("y"));
    if (y < SMALL_TOP || y > SMALL_TOP + SMALL_HEIGHT) text.remove();
  }
  const width = Number(diagram.getAttribute("width")) - SMALL_LEFT - SMALL_RIGHT;
  diagram.setAttribute("viewBox", [SMALL_LEFT, SMALL_TOP, width, SMALL_HEIGHT].join(" "));
  diagram.setAttribute("preserveAspectRatio", "xMidYMax meet");
  diagram.removeAttribute("width");
  diagram.removeAttribute("height");
  diagram.dataset.dgn = chord;
  return diagram;
}
const readDiagramFrets = (position, instrument) =>
  readFrets(position, getOpenStrings(instrument).length);

/** Diagrammes de tous les accords d'une grille, en haut de la page. */
export const createDiagramStrip = (grid) =>
  toElement(app.createDiagramStrip(grid, (chord) => chord, false));
/** Appui long sur un nom d'accord. */
export const watchChordPress = (root, onPress) => app.watchDiagramLongPress(root, onPress);
export const chooseChordPosition = (sheet, chord, onChange) =>
  app.choosePosition(sheet, chord, onChange);

/**
 * Fenêtre de création d'un accord. `onConfirm` reçoit son nom et sa position en texte ;
 * `onFavoriteChange` est appelée quand on y change les favoris.
 */
export function openChordEditor({
  chord,
  position,
  instrument,
  isLocked,
  confirmLabel,
  onConfirm,
  onFavoriteChange,
}) {
  if (instrument && isInstrument(instrument)) app.diagramInstrument = instrument;
  app.openDiagramEditor({
    name: chord,
    a: position ? readDiagramFrets(position, app.diagramInstrument) : undefined,
    lock: isLocked,
    okLabel: confirmLabel,
    onOk: onConfirm,
    onFav: onFavoriteChange,
  });
}
