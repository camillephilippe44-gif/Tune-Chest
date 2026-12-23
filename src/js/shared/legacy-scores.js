/** Pont : dessin et lecture d'une partition (js/legacy/01, 03 et 10, js/features/tablature/). */
/* global RAbc, Tablature, mkDur, prep, play, gAccEvs, scAbc, abcNoCh, Versions */
/* global drSave, drDel, kbTyping, list */
import { getPlayableAbc } from "./legacy-tune.js";

const FROM_START = 0;
const LOOP = -1;
const ONCE = 1;
const THREE_TIMES = 3;

/** Dessine la partition et rend l'objet d'abcjs. Lève une erreur si le texte est illisible. */
/** Lit une partition sans la dessiner. Rend l'objet d'abcjs. */
export const readScore = (abc) => RAbc("*", abc)[0];
export const drawAbc = (element, abc, options) => RAbc(element, abc, options)[0];

// Tablature choisie dans les réglages
export const getTabInstrument = () => Tablature.getStringInstrument();
export const getTablatureOptions = () => Tablature.getOptions();
export const addButtonNumbers = (abc) => Tablature.addButtonNumbers(abc);

/** Fonction à appeler sur chaque note, dans l'ordre : sa durée en rondes, triolets compris. */
export const createLengthReader = () => mkDur();

/** Accords écrits, ou ceux de la grille du morceau ; ou aucun accord. */
export const getShownAbc = (tune, { hasChords }) =>
  hasChords ? scAbc(tune) : abcNoCh(Versions.getShownAbc(tune));

// Lecture
export function preparePlayback(visual) {
  prep(visual);
}
/** Moment d'un évènement de lecture, dans l'unité attendue par `play`. */
export const toPlaybackTime = (visual, milliseconds) =>
  visual._mpw ? milliseconds / visual._mpw : FROM_START;
export const playFrom = (abc, visual, time, isLoop) =>
  play([abc], visual, time, null, isLoop ? LOOP : ONCE);
/** Joue le morceau avec son accompagnement, et montre la note jouée sur la partition. */
export function playWithScore(tune, visual, time = FROM_START) {
  const abc = getPlayableAbc(tune);
  play([abc], visual, time, gAccEvs(tune, abc), THREE_TIMES);
}

// Partition en cours d'écriture, proposée à la réouverture de l'appli
export const saveDraft = (draft) => drSave(draft);
export const deleteDraft = () => drDel();

export const redrawTunes = () => list();
/** À appeler quand une fenêtre pour jouer s'ouvre ou se ferme (js/features/wake-lock/). */
export const updateWakeLock = () => window.updateWakeLock();
export const isTyping = (event) => Boolean(kbTyping(event));
