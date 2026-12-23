/** Tablature choisie dans les réglages. */

/** Instruments à cordes, dans les termes d'abcjs ; `tuning` va de la corde grave à l'aiguë. */
const STRING_INSTRUMENTS = {
  man: { instrument: "violin" },
  bjo: { instrument: "violin" },
  bzk: { instrument: "guitar", tuning: ["G,", "D", "A", "d"] },
  gtr: { instrument: "guitar" },
  dad: { instrument: "guitar", tuning: ["D,", "A,", "D", "G", "A", "d"] },
};

function readSetting(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

/** Code de l'instrument, à cordes ou à boutons ; vide si aucun. */
export const getChoice = () => readSetting("tc_tab");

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

/** Réglage « Tablature seule » : la portée est cachée. */
export const isTablatureOnly = () =>
  readSetting("tc_tabo") === "1" && Boolean(getStringInstrument());
