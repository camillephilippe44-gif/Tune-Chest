/** État de la reconnaissance : réglages choisis et dernière analyse. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const NO_COUNTDOWN_KEY = "tc_rcnocd";

export const recognition = {
  /** Rythme et tonalité choisis ; vides : devinés. */
  rhythm: "",
  key: "",
  /** Écrire la partition d'un morceau, au lieu de chercher son nom. */
  isTranscribing: false,
  isBusy: false,
  /** Dernière analyse (analysis.js), ou `null`. */
  analysis: null,
};

export const hasCountdown = () => readSettingText(NO_COUNTDOWN_KEY) !== "1";
export const setCountdown = (isOn) => writeSettingText(NO_COUNTDOWN_KEY, isOn ? "0" : "1");

export function startTranscription() {
  recognition.isTranscribing = true;
  recognition.analysis = null;
}
export function stopTranscription() {
  recognition.isTranscribing = false;
}
