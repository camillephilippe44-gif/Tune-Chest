/** Pont : dessin et lecture d'une partition (js/legacy/01, 03 et 10, js/features/tablature/). */
/* global RAbc, Tablature, gAccEvs, Grids, Versions */
/* global list */
import { getPlayableAbc } from "./legacy-tune.js";
import { removeWrittenChords } from "./music/written-chords.js";
import { ENDLESS } from "./playback/events.js";
import { play } from "./playback/player.js";
import { getWholeDuration, prepareTiming } from "./score-view/abcjs-timing.js";

const FROM_START = 0;
const THREE_TIMES = 3;

/** Dessine la partition et rend l'objet d'abcjs. Lève une erreur si le texte est illisible. */
/** Lit une partition sans la dessiner. Rend l'objet d'abcjs. */
export const readScore = (abc) => RAbc("*", abc)[0];
export const drawAbc = (element, abc, options) => RAbc(element, abc, options)[0];

// Tablature choisie dans les réglages
export const getTabInstrument = () => Tablature.getStringInstrument();
export const getTablatureOptions = () => Tablature.getOptions();
export const addButtonNumbers = (abc) => Tablature.addButtonNumbers(abc);

/** Accords écrits, ou ceux de la grille du morceau ; ou aucun accord. */
export const getShownAbc = (tune, { hasChords }) =>
  hasChords ? Grids.getDisplayedAbc(tune) : removeWrittenChords(Versions.getShownAbc(tune));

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
  const chords = gAccEvs(tune, abc);
  play({ scores: [abc], visual, start: time, chords, repeats: THREE_TIMES });
}

export const redrawTunes = () => list();
/** À appeler quand une fenêtre pour jouer s'ouvre ou se ferme (js/features/wake-lock/). */
export const updateWakeLock = () => window.updateWakeLock();
/** Écarte les accords écrits qui se touchent (js/features/grids/). */
export const alignChords = (root) => Grids.alignChords(root);
