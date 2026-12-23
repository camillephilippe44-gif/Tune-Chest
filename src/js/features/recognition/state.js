/** État de la reconnaissance : réglages choisis, mode, et dernière analyse. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const SESSION_KEY = "tc_rcses";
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

/** `true` si plusieurs personnes jouent ensemble. */
export const isInSession = () => readSettingText(SESSION_KEY) === "1";
export const setInSession = (isSession) => writeSettingText(SESSION_KEY, isSession ? "1" : "0");
export const hasCountdown = () => readSettingText(NO_COUNTDOWN_KEY) !== "1";
export const setCountdown = (isOn) => writeSettingText(NO_COUNTDOWN_KEY, isOn ? "0" : "1");

export function startTranscription() {
  recognition.isTranscribing = true;
  recognition.analysis = null;
}
export function stopTranscription() {
  recognition.isTranscribing = false;
}
