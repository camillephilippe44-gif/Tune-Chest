/** Ce que les écrans laissent choisir dans le menu ⚙. */
import { app } from "./registry.js";
import { getActiveTab, getData, openTab, playTunes, saveData } from "./common.js";
import { INSTRUMENTS } from "../shared/playback/instruments.js";
import { setInstrument } from "../shared/playback/settings.js";
import { applyScoreView } from "../shared/score-view/view-mode.js";

export { getInstrumentId as getSound } from "../shared/playback/settings.js";

const ABC = "abc";
const SCORE = "sc";
const SOUND_SAMPLE = "X:1\nM:4/4\nL:1/8\nK:D\nDEFG ABcd|d2 A2 F2 D2|";

/** Redessine l'écran qui est sous les réglages. */
export const redrawScreen = () => openTab(getActiveTab());

// Cet appareil et le dictaphone (js/features/recorder/)
/** Identifiant au hasard de cet appareil, sans lien avec la personne. */
export const getDeviceId = () => app.recorderSettings.deviceId;
export const getRecorderSettings = () => app.recorderSettings;

/** Vidéos de cours (js/features/videos/quality.js). */
export const getVideoSettings = () => app.videos.settings;

// Partitions et grilles
export const getTablatureSettings = () => app.tablature;
export const getGridSettings = () => app.grids;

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
