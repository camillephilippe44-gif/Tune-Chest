/** Dessin et lecture d'une partition (js/shared/score-view/, js/features/tablature/). */
import { app } from "./registry.js";
import { getPlayableAbc } from "./tune.js";
import { removeWrittenChords } from "../shared/music/written-chords.js";
import { ENDLESS } from "../shared/playback/events.js";
import { play } from "../shared/playback/player.js";
import { getWholeDuration, prepareTiming } from "../shared/score-view/abcjs-timing.js";

const FROM_START = 0;
const THREE_TIMES = 3;

/** Lit une partition sans la dessiner. Rend l'objet d'abcjs. */
export const readScore = (abc) => app.drawScore("*", abc)[0];
/** Dessine la partition et rend l'objet d'abcjs. Lève une erreur si le texte est illisible. */
export const drawAbc = (element, abc, options) => app.drawScore(element, abc, options)[0];

// Tablature choisie dans les réglages
export const getTabInstrument = () => app.tablature.getStringInstrument();
export const getTablatureOptions = () => app.tablature.getOptions();
export const addButtonNumbers = (abc) => app.tablature.addButtonNumbers(abc);

/** Accords écrits, ou ceux de la grille du morceau ; ou aucun accord. */
export const getShownAbc = (tune, { hasChords }) =>
  hasChords ? app.grids.getDisplayedAbc(tune) : removeWrittenChords(app.versions.getShownAbc(tune));

// Lecture
export function preparePlayback(visual) {
  prepareTiming(visual);
}
/** Moment d'un évènement de lecture, dans l'unité attendue par `play`. */
export function toPlaybackTime(visual, milliseconds) {
  const wholeDuration = getWholeDuration(visual);
  return wholeDuration ? milliseconds / wholeDuration : FROM_START;
}
export const playFrom = (abc, visual, time, isLoop) =>
  play({ scores: [abc], visual, start: time, repeats: isLoop ? ENDLESS : 1 });
/** Joue le morceau avec son accompagnement, et montre la note jouée sur la partition. */
export function playWithScore(tune, visual, time = FROM_START) {
  const abc = getPlayableAbc(tune);
  const chords = app.listTuneChords(tune, abc);
  play({ scores: [abc], visual, start: time, chords, repeats: THREE_TIMES });
}

export const redrawTunes = () => app.drawTuneList();
/** À appeler quand une fenêtre pour jouer s'ouvre ou se ferme (js/features/wake-lock/). */
export const updateWakeLock = () => app.updateWakeLock();
/** Garde l'écran allumé sans fenêtre ouverte : `reason` le demande tant que `isHeld` est vrai. */
export const holdScreen = (reason, isHeld) => app.holdScreen(reason, isHeld);
/** Grille d'accords à ajouter sous la partition imprimée, ou `null`. */
export function createPrintedGrid(tune, textSize) {
  const grid = tune.id && app.grids.listGrids(tune).find(app.grids.isFilled);
  return grid ? app.grids.createBarGrid(grid, { textSize }) : null;
}
/** Adapte la taille des accords à celle des cases, une fois la grille dans la page. */
export const fitGrids = (root) => app.grids.fitGrids(root);
/** Écarte les accords écrits qui se touchent (js/features/grids/). */
export const alignChords = (root) => app.grids.alignChords(root);
/** Mélodie d'une chanson, reprise d'un brouillon. */
export const saveSongScore = (songId, abc) => app.saveSongScore(songId, abc);
/** Portée d'une partition libre ; faux si elle n'existe plus. */
export const saveFreeScore = (place, abc) => app.saveFreeScore(place, abc);
