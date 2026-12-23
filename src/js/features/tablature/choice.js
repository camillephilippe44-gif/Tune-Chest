/** Tablature choisie dans les réglages. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";

/** Instruments à cordes, dans les termes d'abcjs ; `tuning` va de la corde grave à l'aiguë. */
const STRING_INSTRUMENTS = {
  man: { instrument: "violin" },
  bjo: { instrument: "violin" },
  bzk: { instrument: "guitar", tuning: ["G,", "D", "A", "d"] },
  gtr: { instrument: "guitar" },
  dad: { instrument: "guitar", tuning: ["D,", "A,", "D", "G", "A", "d"] },
};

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

/** Options d'abcjs qui ajoutent la tablature ; vides sans instrument à cordes. */
export function getTablatureOptions() {
  const instrument = STRING_INSTRUMENTS[getChoice()];
  return instrument ? { tablature: [{ ...instrument }] } : {};
}

/** Réglage « Tablature seule », même s'il n'a pas d'effet avec l'instrument choisi. */
export const wantsTablatureOnly = () => readSettingText(ONLY_KEY) === "1";
export const setTablatureOnly = (isOn) => writeSettingText(ONLY_KEY, isOn ? "1" : "0");
/** La portée est cachée. */
export const isTablatureOnly = () => wantsTablatureOnly() && Boolean(getStringInstrument());
