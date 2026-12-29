/** État de la reconnaissance : réglages choisis et dernière analyse. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";

/** « Je ne sais pas », choisi avant d'écrire une partition. */
export const UNKNOWN = "?";
const NO_COUNTDOWN_KEY = "tc_rcnocd";

export const recognition = {
  /** Rythme et tonalité choisis ; vides, ou « ? » : devinés. */
  rhythm: "",
  key: "",
  /** Tempo tapé avant d'écrire une partition, ou `null` ; il donne la vitesse du décompte. */
  tempo: null,
  /**
   * Temps du dernier enregistrement, en secondes : `{ interval, first }`, `first` étant le temps qui
   * suit le décompte ; `null` sans tempo tapé.
   */
  beat: null,
  /** Écran « Écrire une partition », au lieu de « Reconnaître ». */
  isTranscribing: false,
  isBusy: false,
  /** Dernière analyse (analysis.js), ou `null`. */
  analysis: null,
};

export const hasCountdown = () => readSettingText(NO_COUNTDOWN_KEY) !== "1";
export const setCountdown = (isOn) => writeSettingText(NO_COUNTDOWN_KEY, isOn ? "0" : "1");

/** Passe de « Reconnaître » à « Écrire une partition », ou l'inverse. Rend `true` si ça change. */
export function setTranscribing(isTranscribing) {
  if (recognition.isTranscribing === isTranscribing) return false;
  Object.assign(recognition, { isTranscribing, analysis: null, beat: null, rhythm: "", key: "" });
  return true;
}
