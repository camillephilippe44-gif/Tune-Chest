/** Instruments à cordes des diagrammes, et leur accordage. */

/**
 * `openStrings` : notes des cordes à vide, en numéros MIDI, de la plus grave à la plus aiguë ;
 * `maxStretch` : écart de cases que la main peut couvrir ;
 * `minStrings` : nombre de cordes qu'une position doit faire sonner.
 */
export const INSTRUMENTS = {
  std: {
    label: "Guitare standard",
    openStrings: [40, 45, 50, 55, 59, 64],
    maxStretch: 3,
    minStrings: 3,
  },
  dad: {
    label: "Guitare DADGAD",
    openStrings: [38, 45, 50, 55, 57, 62],
    maxStretch: 3,
    minStrings: 4,
  },
  man: {
    label: "Mandoline (G D A E)",
    openStrings: [55, 62, 69, 76],
    maxStretch: 4,
    minStrings: 3,
  },
  bzke: {
    label: "Bouzouki (G D A E)",
    openStrings: [43, 50, 57, 64],
    maxStretch: 3,
    minStrings: 3,
  },
  bzk: {
    label: "Bouzouki (G D A D)",
    openStrings: [43, 50, 57, 62],
    maxStretch: 3,
    minStrings: 3,
  },
  bzka: {
    label: "Bouzouki (A D A D)",
    openStrings: [45, 50, 57, 62],
    maxStretch: 3,
    minStrings: 3,
  },
};

export const STANDARD_GUITAR = "std";
export const isInstrument = (id) => Boolean(INSTRUMENTS[id]);
export const getInstrumentName = (id) => INSTRUMENTS[id].label;
export const getOpenStrings = (id) => INSTRUMENTS[id].openStrings;
