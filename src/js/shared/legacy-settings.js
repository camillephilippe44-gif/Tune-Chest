/** Pont des réglages : ce que les écrans et l'ancien code laissent choisir dans le menu ⚙. */
/* global RecorderSettings, Tablature, Grids, S, KEY, INS, abcvApply */
/* global INSTR:writable */
import { getActiveTab, openTab, playTunes, saveData } from "./legacy.js";
import { writeSettingText } from "./storage.js";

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
export const getTuneView = () => S.abcView || SCORE;
export function setTuneView(view) {
  if (view === ABC) S.abcView = ABC;
  else delete S.abcView;
  saveData();
  for (const element of document.querySelectorAll(".abcvE")) {
    delete element.dataset.v;
    abcvApply(element);
  }
}

// Son de lecture (js/legacy/01-base.js)
/** Instruments : `[{ value, label }]`. */
export const listSounds = () =>
  Object.entries(INS).map(([value, { n: label }]) => ({ value, label }));
export const getSound = () => INSTR;
/** Change l'instrument, et fait entendre quelques notes. */
export function setSound(value) {
  INSTR = value;
  writeSettingText(`${KEY}_ins`, value);
  playTunes([SOUND_SAMPLE]);
}
