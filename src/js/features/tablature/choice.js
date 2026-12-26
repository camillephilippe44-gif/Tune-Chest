/** Tablature choisie dans les réglages. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";
import { WHISTLES } from "./model/whistle.js";

/** Instruments à cordes, dans les termes d'abcjs ; `tuning` va de la corde grave à l'aiguë. */
const STRING_INSTRUMENTS = {
  man: { instrument: "violin" },
  bjo: { instrument: "violin" },
  bzk: { instrument: "guitar", tuning: ["G,", "D", "A", "d"] },
  gtr: { instrument: "guitar" },
  dad: { instrument: "guitar", tuning: ["D,", "A,", "D", "G", "A", "d"] },
};

/** Assez petit pour que six trous tiennent sous la portée. */
const FINGERING_FONT = "Helvetica 11";
const CHOICE_KEY = "tc_tab";
const ONLY_KEY = "tc_tabo";

/** Code de l'instrument, à cordes ou à boutons ; vide si aucun. */
export const getChoice = () => readSettingText(CHOICE_KEY) || "";
export const setChoice = (choice) => writeSettingText(CHOICE_KEY, choice);

/** Code de l'instrument à cordes choisi, ou `null`. */
export function getStringInstrument() {
  const choice = getChoice();
  return STRING_INSTRUMENTS[choice] ? choice : null;
}

export const isWhistle = () => Boolean(WHISTLES[getChoice()]);

/** Options d'abcjs pour la tablature ou les doigtés ; vides pour les autres instruments. */
export function getTablatureOptions() {
  if (isWhistle()) return { format: { annotationfont: FINGERING_FONT } };
  const instrument = STRING_INSTRUMENTS[getChoice()];
  return instrument ? { tablature: [{ ...instrument }] } : {};
}

/** Réglage « Tablature seule », même s'il n'a pas d'effet avec l'instrument choisi. */
export const wantsTablatureOnly = () => readSettingText(ONLY_KEY) === "1";
export const setTablatureOnly = (isOn) => writeSettingText(ONLY_KEY, isOn ? "1" : "0");
/** La portée est cachée. */
export const isTablatureOnly = () => wantsTablatureOnly() && Boolean(getStringInstrument());
