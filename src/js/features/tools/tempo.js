/** Métronome : mesures, tempos et accents. Calcul pur, testé par tests/unit/metronome.test.mjs. */
import { DOTTED, getFamily, HALF, isCompound, QUARTER } from "../../core/rhythm-tempos.js";
import { last } from "../../shared/lists.js";

/** Temps par mesure. */
export const TIME_SIGNATURES = {
  "2/4": 2,
  "3/4": 3,
  "4/4": 4,
  "2/2": 2,
  "5/4": 5,
  "6/8": 2,
  "9/8": 3,
  "12/8": 4,
  "7/8": 7,
};

/** Mesure battue pour chaque rythme ; un reel se bat en deux, à la blanche. */
export const PRESETS = [
  { rhythm: "reel", signature: "2/2" },
  { rhythm: "jig", signature: "6/8" },
  { rhythm: "slip jig", signature: "9/8" },
  { rhythm: "hornpipe", signature: "2/2" },
  { rhythm: "polka", signature: "2/4" },
  { rhythm: "slide", signature: "12/8" },
  { rhythm: "waltz", signature: "3/4" },
  { rhythm: "mazurka", signature: "3/4" },
  { rhythm: "polska", signature: "3/4" },
  { rhythm: "march", signature: "4/4" },
  { rhythm: "slow air", signature: "3/4" },
].map(({ rhythm, signature }) => ({ signature, ...getFamily(rhythm) }));

/** Note battue à chaque temps : noires pointées en 6/8, 9/8 et 12/8. */
export function getBeatName(signature) {
  const meter = signature.split("/").map(Number);
  if (isCompound(meter)) return DOTTED.name;
  return { 2: HALF.name, 4: QUARTER.name }[meter[1]] || "croches";
}

export const MUTED = 0;
export const NORMAL = 1;
export const STRONG = 2;

const TEMPO = { min: 30, max: 300 };
/** Au-dessus de ce tempo, les boutons − et + avancent plus vite. */
const FAST_TEMPO = 160;

export const clampTempo = (tempo) => Math.max(TEMPO.min, Math.min(TEMPO.max, Math.round(tempo)));
export const slower = (tempo) => tempo - (tempo > FAST_TEMPO ? 4 : 2);
export const faster = (tempo) => tempo + (tempo >= FAST_TEMPO ? 4 : 2);

/** Accents enregistrés s'ils vont avec la mesure ; sinon, seul le premier temps est fort. */
export function getAccents(signature, saved) {
  const beats = TIME_SIGNATURES[signature] ?? TIME_SIGNATURES["4/4"];
  if (Array.isArray(saved) && saved.length === beats) return saved;
  return Array.from({ length: beats }, (_, beat) => (beat === 0 ? STRONG : NORMAL));
}

/** Toucher un temps : fort, puis normal, puis muet, puis fort. */
export const nextAccent = (accent) => (accent === MUTED ? STRONG : accent - 1);

export const TAPS_NEEDED = 4;
const MAX_TAPS = 12;
const PAUSE_MS = 2000;

/** Ajoute un appui ; recommence à zéro après une pause ou un écart trop irrégulier. */
export function addTap(taps, now) {
  const previous = last(taps);
  if (previous === undefined || now - previous > PAUSE_MS) return [now];
  const interval = getAverageInterval(taps);
  const isIrregular = now - previous < interval * 0.6 || now - previous > interval * 1.6;
  if (taps.length >= 2 && isIrregular) return [now];
  return [...taps, now].slice(-MAX_TAPS);
}

const getAverageInterval = (taps) => (last(taps) - taps[0]) / (taps.length - 1);

/** Tempo des appuis, ou `null` tant qu'il n'y en a pas assez. */
export const getTappedTempo = (taps) =>
  taps.length < TAPS_NEEDED ? null : clampTempo(60000 / getAverageInterval(taps));
