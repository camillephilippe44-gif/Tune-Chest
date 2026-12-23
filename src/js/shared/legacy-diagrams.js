/** Pont vers les diagrammes d'accords (js/features/diagrams/) et leurs réglages. */
/* global dgPick, dgSvg, dgSelHtml, dgStrip, dgLong, dgEditor, dgChoose, dgSave */
/* global DGON:writable, DGTUN:writable */
import { toElement } from "./legacy.js";
import { getOpenStrings, isInstrument, readFrets, writeFrets } from "./legacy-chords.js";

export const areDiagramsShown = () => DGON;
export function toggleDiagrams() {
  DGON = !DGON;
  dgSave();
}

export const getInstrument = () => DGTUN;
export function setInstrument(instrument) {
  if (!isInstrument(instrument)) return;
  DGTUN = instrument;
  dgSave();
}
export const createInstrumentSelect = () => toElement(dgSelHtml());

/** Position de l'accord sur l'instrument choisi, en texte ; vide si aucune n'est connue. */
export function findPosition(sheet, chord) {
  const frets = dgPick(sheet, chord);
  return frets ? writeFrets(frets) : "";
}
export function createDiagram({ n: chord, f: position, t: instrument }) {
  const frets = isInstrument(instrument) && readDiagramFrets(position, instrument);
  return frets ? toElement(dgSvg(chord, frets)) : null;
}
const readDiagramFrets = (position, instrument) =>
  readFrets(position, getOpenStrings(instrument).length);

/** Diagrammes de tous les accords d'une grille, en haut de la page. */
export const createDiagramStrip = (grid) => toElement(dgStrip(grid, (chord) => chord, false));
/** Appui long sur un nom d'accord. */
export const watchChordPress = (root, onPress) => dgLong(root, onPress);
export const chooseChordPosition = (sheet, chord, onChange) => dgChoose(sheet, chord, onChange);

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
  if (instrument && isInstrument(instrument)) DGTUN = instrument;
  dgEditor({
    name: chord,
    a: position ? readDiagramFrets(position, DGTUN) : undefined,
    lock: isLocked,
    okLabel: confirmLabel,
    onOk: onConfirm,
    onFav: onFavoriteChange,
  });
}
