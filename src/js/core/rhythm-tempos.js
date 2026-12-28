/**
 * Tempo de chaque rythme : un reel reprend toujours le tempo des reels, une jig celui des jigs…
 * Un tempo se compte en temps par minute ; la note qui fait un temps dépend de la mesure.
 * Calcul pur, testé par tests/unit/rhythm-tempos.test.mjs.
 */

/** Note qui fait un temps ; `length` : sa durée, en rondes. */
export const HALF = { id: "half", name: "blanches", length: 1 / 2 };
export const QUARTER = { id: "quarter", name: "noires", length: 1 / 4 };
export const DOTTED = { id: "dotted", name: "noires pointées", length: 3 / 8 };

export const TEMPO = { min: 30, max: 240 };

/** `isFast` : à quatre temps, on bat les blanches (deux temps par mesure). */
const FAMILIES = {
  reel: { name: "Reel", tempo: 112, isFast: true },
  jig: { name: "Jig", tempo: 127 },
  "slip jig": { name: "Slip jig", tempo: 96 },
  hornpipe: { name: "Hornpipe", tempo: 90, isFast: true },
  polka: { name: "Polka", tempo: 136 },
  slide: { name: "Slide", tempo: 136 },
  waltz: { name: "Valse", tempo: 150 },
  mazurka: { name: "Mazurka", tempo: 140 },
  polska: { name: "Polska", tempo: 110 },
  march: { name: "Marche", tempo: 100 },
  "slow air": { name: "Slow air", tempo: 60 },
  barndance: { name: "Barndance", tempo: 90, isFast: true },
  strathspey: { name: "Strathspey", tempo: 120 },
  highland: { name: "Highland", tempo: 90, isFast: true },
  song: { name: "Chanson", tempo: 90 },
  fling: { name: "Fling", tempo: 90, isFast: true },
};

/** Rythmes qui partagent le tempo d'un autre. */
const ALIASES = {
  "single reel": "reel",
  "single jig": "jig",
  "double jig": "jig",
  "hop jig": "slip jig",
};

/** Sans rythme connu, la mesure donne la famille. */
const FAMILY_BY_METER = {
  "6/8": "jig",
  "9/8": "slip jig",
  "12/8": "slide",
  "2/4": "polka",
  "3/4": "waltz",
};

export const getFamily = (id) => FAMILIES[id] || FAMILIES.reel;
export const clampTempo = (tempo) =>
  Math.max(TEMPO.min, Math.min(TEMPO.max, Math.round(Number(tempo))));

/** Mesure écrite dans une partition : `[6, 8]`. « C » vaut 4/4, « C| » vaut 2/2. */
export function readMeter(abc) {
  const [, text = ""] = /^M:\s*(\S+)/m.exec(String(abc || "")) || [];
  if (text.startsWith("C|")) return [2, 2];
  const [, beats, unit] = /^(\d+)\/(\d+)/.exec(text) || [];
  return beats ? [Number(beats), Number(unit)] : [4, 4];
}

export const isCompound = ([beats, unit]) => unit === 8 && beats % 3 === 0;

/** Rythme et temps d'une partition : `{ family: "jig", beat: DOTTED }`. */
export function readRhythmTempo(abc) {
  const meter = readMeter(abc);
  const [, written = ""] = /^R:[ \t]*(.*)$/m.exec(String(abc || "")) || [];
  const rhythm = written.trim().toLowerCase();
  const known = ALIASES[rhythm] || rhythm;
  const family = FAMILIES[known] ? known : FAMILY_BY_METER[meter.join("/")] || "reel";
  return { family, beat: findBeat(meter, FAMILIES[family]) };
}

function findBeat([beats, unit], { isFast }) {
  if (isCompound([beats, unit])) return DOTTED;
  return isFast && beats === unit ? HALF : QUARTER;
}
