/** Doigté à afficher : celui choisi par la personne, sinon celui du dictionnaire, sinon le plus naturel. */
import { getData, getLanguage, saveData } from "../../shared/legacy.js";
import { getKnownFingerings, writeFrets } from "../../shared/legacy-chords.js";
import { THUMB, guessFingering, parseFingering, reassignFinger } from "./fingering.js";

const GUITAR_STRINGS = 6;
let knownFingerings = null;

export const getFingering = (frets) =>
  getChosenFingering(frets) ?? getKnownFingering(frets) ?? guessFingering(frets);

const getChosenFingering = (frets) => parseFingering(frets, getData().dgfg?.[writeFrets(frets)]);

function getKnownFingering(frets) {
  if (frets.length !== GUITAR_STRINGS) return null;
  knownFingerings ??= getKnownFingerings();
  return parseFingering(frets, knownFingerings[writeFrets(frets)]);
}

export const hasChosenFingering = (frets) => Boolean(getChosenFingering(frets));

export function chooseFinger(frets, string, finger) {
  const chosen = (getData().dgfg ??= {});
  chosen[writeFrets(frets)] = reassignFinger(frets, string, finger).join("");
  saveData();
}

export function forgetFingering(frets) {
  const chosen = getData().dgfg;
  if (!chosen) return;
  delete chosen[writeFrets(frets)];
  saveData();
}

/** Le pouce s'écrit P en français, T en anglais. */
export function getFingerLabel(finger) {
  if (finger !== THUMB) return String(finger);
  return getLanguage() === "en" ? "T" : "P";
}
