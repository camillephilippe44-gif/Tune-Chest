/** Diagrammes d'accords (js/features/diagrams/) et leurs réglages. */
import { app } from "./registry.js";
import { toElement } from "./common.js";
import { getOpenStrings, isInstrument, readFrets, writeFrets } from "./chords.js";

export const areDiagramsShown = () => app.areDiagramsShown;
export function toggleDiagrams() {
  app.areDiagramsShown = !app.areDiagramsShown;
  app.saveDiagramSettings();
}

export const getInstrument = () => app.diagramInstrument;
export function setInstrument(instrument) {
  if (!isInstrument(instrument)) return;
  app.diagramInstrument = instrument;
  app.saveDiagramSettings();
}
export const createInstrumentSelect = () => toElement(app.createInstrumentSelect());

/** Position de l'accord sur l'instrument choisi, en texte ; vide si aucune n'est connue. */
export function findPosition(sheet, chord) {
  const frets = app.pickDiagram(sheet, chord);
  return frets ? writeFrets(frets) : "";
}
export function createDiagram({ n: chord, f: position, t: instrument }) {
  const frets = isInstrument(instrument) && readDiagramFrets(position, instrument);
  return frets ? toElement(app.drawDiagram(chord, frets)) : null;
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
