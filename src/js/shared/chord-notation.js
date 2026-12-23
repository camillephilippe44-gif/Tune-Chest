/** Façon d'écrire les accords choisie dans les réglages : symboles (Δ, ø, °) ou texte (maj7, dim). */
import { writeSymbols } from "./music/chord-names.js";
import { readSettingText } from "./storage.js";

const NOTATION_KEY = "tc_chn";
const TEXT = "txt";

export const areSymbolsShown = () => readSettingText(NOTATION_KEY) !== TEXT;
export const formatChord = (chord) => (areSymbolsShown() ? writeSymbols(chord) : String(chord));
