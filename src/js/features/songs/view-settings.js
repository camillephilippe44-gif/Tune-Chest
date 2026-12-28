/**
 * Réglages d'affichage des chansons, gardés sur l'appareil (`tc_sgfs`).
 * - sg : ceux de chaque chanson (fs taille du texte, w contenu affiché, nc accords cachés) ; les
 *   mêmes noms à la racine sont les réglages de départ ;
 * - dk : plein écran blanc sur noir (1) ou noir sur blanc (0) ; sans choix, comme l'appli ;
 * - fl : en plein écran, première ligne de chaque couplet en plus grand ;
 * - co : chansons au capo activé ; cf : cases choisies ici ; tr : transpositions.
 */
import { readSetting, writeSetting } from "../../shared/storage.js";
import { isDarkShown } from "../../shared/theme.js";

const STORAGE_KEY = "tc_sgfs";
const DEFAULTS = { fs: 20, w: "b" };
const SMALLEST_TEXT = 12;
const LARGEST_TEXT = 48;
/** Sans choix de la personne, un texte court ne devient pas plus grand que ça. */
const LARGEST_AUTOMATIC_TEXT = 34;
const OCTAVE = 12;
const LOWEST_TRANSPOSITION = -5;
export const LYRICS = "p";
export const GRID = "g";
export const BOTH = "b";
/** Partition facultative, avec les paroles sous les notes. */
export const SCORE = "s";

const settings = { ...DEFAULTS, ...readSetting(STORAGE_KEY, {}) };
const save = () => writeSetting(STORAGE_KEY, settings);

/** Réglage propre à la chanson ou, tant qu'elle n'en a pas, celui de départ. */
const getOwn = (song, name) => settings.sg?.[song.id]?.[name] ?? settings[name];
function setOwn(song, name, value) {
  settings.sg = { ...settings.sg, [song.id]: { ...settings.sg?.[song.id], [name]: value } };
  save();
}

export const LYRICS_SIZES = { smallest: SMALLEST_TEXT, largest: LARGEST_TEXT };
/** Taille d'une grille seule. */
export const getTextSize = (song) => getOwn(song, "fs");
/** Taille des paroles : celle choisie pour la chanson, sans couper de ligne (`fitted`). */
export const getLyricsSize = (song, fitted) =>
  Math.min(settings.sg?.[song.id]?.fs || LARGEST_AUTOMATIC_TEXT, fitted);
export const setTextSize = (song, size) =>
  setOwn(song, "fs", Math.max(SMALLEST_TEXT, Math.min(LARGEST_TEXT, size)));

export const getShownPart = (song) => getOwn(song, "w");
export const setShownPart = (song, part) => setOwn(song, "w", part);

export const areChordsHidden = (song) => Boolean(getOwn(song, "nc"));
export const toggleChords = (song) => setOwn(song, "nc", areChordsHidden(song) ? 0 : 1);

/** Fond noir en plein écran, pour toutes les chansons. */
export const isFullScreenDark = () => Boolean(settings.dk ?? isDarkShown());
export const hasFullScreenColors = () => settings.dk != null;
export function invertFullScreen() {
  settings.dk = isFullScreenDark() ? 0 : 1;
  save();
}

/** Première ligne de chaque couplet en plus grand, pour toutes les chansons en plein écran. */
export const areVerseStartsLarge = () => Boolean(settings.fl);
export function toggleVerseStarts() {
  settings.fl = settings.fl ? 0 : 1;
  save();
}

/** Case du capo : celle choisie ici, sinon celle des infos de la chanson. */
export const getCapoFret = (song) => Number(settings.cf?.[song.id] || song.capo) || 0;
/** Case gardée sur cet appareil seulement ; 0 revient à celle des infos. */
export const setOwnCapoFret = (song, fret) => setForSong("cf", song, fret);

/** Case du capo s'il est activé, sinon 0 ; `getCapo` (capo-use.js) tient compte de l'instrument. */
export const getChosenCapo = (song) => (settings.co?.[song.id] ? getCapoFret(song) : 0);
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
