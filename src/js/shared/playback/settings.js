/** Réglages de la lecture, communs à toute l'appli. */
import { STORAGE } from "../../core/storage.js";
import { readSettingText, writeSettingText } from "../storage.js";
import { DEFAULT_INSTRUMENT, INSTRUMENTS } from "./instruments.js";

const MUTED_MELODY = "tc_meloff";
const LOOP = "tc_gloop";
const ON = "1";

const settings = {
  tempo: 200,
  instrument: readSettingText(STORAGE.sound) || DEFAULT_INSTRUMENT,
  /** Temps battus avant la lecture : 0, 4 ou 8. */
  countIn: 0,
  isMelodyMuted: readSettingText(MUTED_MELODY) === ON,
  isLooping: readSettingText(LOOP) === ON,
};

/** Tempo en noires par minute. Les nombres affichés (`.bv`) suivent. */
export const getTempo = () => settings.tempo;
export function setTempo(beatsPerMinute) {
  settings.tempo = Number(beatsPerMinute);
  for (const label of document.querySelectorAll(".bv")) label.textContent = settings.tempo;
}

export const getInstrumentId = () => settings.instrument;
export const getInstrument = () =>
  INSTRUMENTS[settings.instrument] || INSTRUMENTS[DEFAULT_INSTRUMENT];
export function setInstrument(id) {
  settings.instrument = id;
  writeSettingText(STORAGE.sound, id);
}

export const getCountIn = () => settings.countIn;
export function setCountIn(beats) {
  settings.countIn = beats;
}

/** Mélodie coupée : seuls les accords s'entendent. */
export const isMelodyMuted = () => settings.isMelodyMuted;
export function muteMelody(isMuted) {
  settings.isMelodyMuted = isMuted;
  writeSettingText(MUTED_MELODY, isMuted ? ON : "0");
}

/** Lecture des grilles en boucle. */
export const isLooping = () => settings.isLooping;
export function setLooping(isLooping) {
  settings.isLooping = isLooping;
  writeSettingText(LOOP, isLooping ? ON : "");
}
