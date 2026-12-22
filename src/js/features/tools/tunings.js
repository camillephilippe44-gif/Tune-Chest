/**
 * Instruments de l'accordeur. Une corde : `{ midi, cents }`, sa note et son écart (en centièmes
 * de demi-ton) avec le tempérament égal, celui des pianos. `explanation` : gabarit de tools.html.
 */

/** Une quinte juste fait 702 centièmes, au lieu de 700 au tempérament égal. */
const FIFTH = 1.955;

const FIFTHS_GROUP = "Famille du violon (quintes justes)";

const strings = (...list) => list.map(([midi, cents = 0]) => ({ midi, cents }));
/** Sol, Ré, La, Mi en quintes justes, à partir du Sol donné. */
const violinStrings = (g) => strings([g, -2 * FIFTH], [g + 7, -FIFTH], [g + 14], [g + 21, FIFTH]);
/** Do, Sol, Ré, La en quintes justes, à partir du Do donné. */
const violaStrings = (c) =>
  strings([c, -3 * FIFTH], [c + 7, -2 * FIFTH], [c + 14, -FIFTH], [c + 21]);

const fifths = (name, instrumentStrings) => ({
  name,
  group: FIFTHS_GROUP,
  strings: instrumentStrings,
  explanation: "explain-fifths",
});

export const CHROMATIC = "";

/** Les noms (`fid`, `vla`…) sont enregistrés sur l'appareil : ne pas les changer. */
export const TUNINGS = {
  [CHROMATIC]: {
    name: "Chromatique (tempérament égal)",
    group: "Chromatique",
    strings: [],
  },
  fid: fifths("Violon · G D A E", violinStrings(55)),
  vla: fifths("Alto · C G D A", violaStrings(48)),
  vc: fifths("Violoncelle · C G D A", violaStrings(36)),
  mand: fifths("Mandoline · G D A E", violinStrings(55)),
  ban: fifths("Banjo ténor · G D A E", violinStrings(43)),
  bzk: fifths("Bouzouki · G D A D", strings([43, -2 * FIFTH], [50, -FIFTH], [57], [62, -FIFTH])),
  bzk2: fifths("Bouzouki · A D A D", strings([45], [50, -FIFTH], [57], [62, -FIFTH])),
  gui: {
    name: "Guitare standard · adoucie",
    group: "Guitare",
    strings: strings([40, -2.3], [45], [50], [55, -0.4], [59, -2.1], [64, -2.3]),
    explanation: "explain-soft-guitar",
  },
  guie: {
    name: "Guitare standard · tempérament égal",
    group: "Guitare",
    strings: strings([40], [45], [50], [55], [59], [64]),
  },
  dad: {
    name: "Guitare DADGAD · quintes justes",
    group: "Guitare",
    strings: strings([38, -FIFTH], [45], [50, -FIFTH], [55, -2 * FIFTH], [57], [62, -FIFTH]),
    explanation: "explain-dadgad",
  },
  uke: {
    name: "Ukulélé · G C E A",
    group: "Autres",
    strings: strings([67], [60], [64], [69]),
  },
};

/** Diapasons proposés, en hertz. */
export const REFERENCES = [430, 432, 435, 438, 439, 440, 441, 442, 443, 444, 445];
export const DEFAULT_REFERENCE = 440;
