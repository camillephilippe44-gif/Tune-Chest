/**
 * Réglages d'affichage des chansons, gardés sur l'appareil (`tc_sgfs`) : `fs` taille du texte,
 * `w` contenu affiché, `nc` accords cachés, `co` chansons au capo activé, `tr` transpositions.
 */
import { readSetting, writeSetting } from "../../shared/storage.js";

const STORAGE_KEY = "tc_sgfs";
const DEFAULTS = { fs: 20, w: "b" };
const OCTAVE = 12;
const LOWEST_TRANSPOSITION = -5;
export const LYRICS = "p";
export const GRID = "g";
export const BOTH = "b";
/** Partition facultative, avec les paroles sous les notes. */
export const SCORE = "s";

const settings = { ...DEFAULTS, ...readSetting(STORAGE_KEY, {}) };
const save = () => writeSetting(STORAGE_KEY, settings);

export const getTextSize = () => settings.fs;
export function setTextSize(size) {
  settings.fs = Math.max(12, Math.min(48, size));
  save();
}

export const getShownPart = () => settings.w;
export function setShownPart(part) {
  settings.w = part;
  save();
}

export const areChordsHidden = () => Boolean(settings.nc);
export function toggleChords() {
  settings.nc = settings.nc ? 0 : 1;
  save();
}

/** Capo de la chanson s'il est activé, sinon 0. */
export const getCapo = (song) => (settings.co?.[song.id] && song.capo > 0 ? Number(song.capo) : 0);
export function enableCapo(song, isEnabled) {
  setForSong("co", song, isEnabled ? 1 : 0);
}

/** Demi-tons ajoutés aux accords entendus. */
export const getTransposition = (song) => Number(settings.tr?.[song.id]) || 0;
/** Garde la transposition entre −5 et +6 demi-tons. */
export function setTransposition(song, semitones) {
  const offset = semitones - LOWEST_TRANSPOSITION;
  const kept = (((offset % OCTAVE) + OCTAVE) % OCTAVE) + LOWEST_TRANSPOSITION;
  setForSong("tr", song, semitones && kept);
}

function setForSong(name, song, value) {
  const values = { ...settings[name] };
  if (value) values[song.id] = value;
  else delete values[song.id];
  settings[name] = values;
  save();
}
