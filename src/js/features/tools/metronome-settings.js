/** Réglages du métronome, gardés sur l'appareil. */
import { readSetting, writeSetting } from "../../shared/storage.js";
import { clampTempo, getAccents } from "./tempo.js";

const MIDDLE = 50;
const LOUDEST_GAIN = 6;

const saved = readSetting("tc_met", {});
export const settings = {
  tempo: clampTempo(Number(saved.bpm) || 100),
  signature: saved.sig || "4/4",
  accents: getAccents(saved.sig, saved.acc),
};

export function saveSettings() {
  const { tempo, signature, accents } = settings;
  writeSetting("tc_met", { bpm: tempo, sig: signature, acc: accents });
}
export function setTempo(tempo) {
  settings.tempo = clampTempo(tempo);
  saveSettings();
}
/** Change de mesure et remet les accents d'origine. */
export function setSignature(signature) {
  settings.signature = signature;
  settings.accents = getAccents(signature);
  saveSettings();
}

/** Curseurs de 0 à 100. */
const readSlider = (key) => {
  const value = Number(readSetting(key, MIDDLE));
  return Number.isFinite(value) ? value : MIDDLE;
};
export const getVolume = () => readSlider("tc_mvol");
export const saveVolume = (volume) => writeSetting("tc_mvol", volume);
/** 0 : doux (« toc » de bois). 50 : clic. 100 : tranchant. */
export const getTimbre = () => readSlider("tc_mtim");
export const saveTimbre = (timbre) => writeSetting("tc_mtim", timbre);

/** Volume du son : normal au milieu du curseur, jusqu'à six fois plus fort à la fin. */
export function getGain() {
  const volume = getVolume();
  if (volume <= MIDDLE) return volume / MIDDLE;
  return 1 + ((volume - MIDDLE) / MIDDLE) * (LOUDEST_GAIN - 1);
}
