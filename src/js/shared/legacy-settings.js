/** Pont des réglages : ce que les écrans et l'ancien code laissent choisir dans le menu ⚙. */
/* global RecorderSettings, Tablature, Grids */
import { getActiveTab, getData, openTab, playTunes, saveData } from "./legacy.js";
import { INSTRUMENTS } from "./playback/instruments.js";
import { setInstrument } from "./playback/settings.js";
import { applyScoreView } from "./score-view/view-mode.js";

export { getInstrumentId as getSound } from "./playback/settings.js";

const ABC = "abc";
const SCORE = "sc";
const SOUND_SAMPLE = "X:1\nM:4/4\nL:1/8\nK:D\nDEFG ABcd|d2 A2 F2 D2|";

/** Redessine l'écran qui est sous les réglages. */
export const redrawScreen = () => openTab(getActiveTab());

// Cet appareil et le dictaphone (js/features/recorder/)
/** Identifiant au hasard de cet appareil, sans lien avec la personne. */
export const getDeviceId = () => RecorderSettings.deviceId;
export const getRecorderSettings = () => RecorderSettings;

// Partitions et grilles
export const getTablatureSettings = () => Tablature;
export const getGridSettings = () => Grids;

/** `abc` : les morceaux s'affichent en texte ABC ; `sc` : en partition. */
export const getTuneView = () => getData().abcView || SCORE;
export function setTuneView(view) {
  if (view === ABC) getData().abcView = ABC;
  else delete getData().abcView;
  saveData();
  for (const element of document.querySelectorAll(".abcvE")) {
    delete element.dataset.v;
    applyScoreView(element);
  }
}

// Son de lecture (js/shared/playback/)
/** Instruments : `[{ value, label }]`. */
export const listSounds = () =>
  Object.entries(INSTRUMENTS).map(([value, { name: label }]) => ({ value, label }));
/** Change l'instrument, et fait entendre quelques notes. */
export function setSound(value) {
  setInstrument(value);
  playTunes([SOUND_SAMPLE]);
}
