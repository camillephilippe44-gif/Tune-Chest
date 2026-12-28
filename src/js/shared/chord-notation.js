/** Façon d'écrire les accords choisie dans les réglages, gardée sur l'appareil. */
import { writeMinusSign, writeSymbols } from "./music/chord-names.js";
import { readSettingText, writeSettingText } from "./storage.js";

const NOTATION_KEY = "tc_chn";
const TEXT = "txt";
const SYMBOLS = "sym";
const MINOR_KEY = "tc_chm";
const MINUS = "-";
const LETTER = "m";
const BASS_KEY = "tc_chb";
const BELOW = "b";
const ABOVE = "a";

/** Symboles (Δ, ø, °) ou texte (maj7, dim). */
export const areSymbolsShown = () => readSettingText(NOTATION_KEY) !== TEXT;
export const showSymbols = (isOn) => writeSettingText(NOTATION_KEY, isOn ? SYMBOLS : TEXT);

/** Accords mineurs : « A− » au lieu de « Am ». */
export const isMinusShown = () => readSettingText(MINOR_KEY) === MINUS;
export const showMinus = (isOn) => writeSettingText(MINOR_KEY, isOn ? MINUS : LETTER);

/** Basse d'un accord : en bas à droite après une barre, au lieu d'en haut. */
export const isBassBelow = () => readSettingText(BASS_KEY) === BELOW;
export const showBassBelow = (isOn) => writeSettingText(BASS_KEY, isOn ? BELOW : ABOVE);

export function formatChord(chord) {
  const written = areSymbolsShown() ? writeSymbols(chord) : String(chord);
  return isMinusShown() ? writeMinusSign(written) : written;
}
