/** Métronome : mesures, tempos et accents. Calcul pur, testé par tests/unit/metronome.test.mjs. */
import { DOTTED, getFamily, HALF, isCompound, QUARTER } from "../../core/rhythm-tempos.js";

export {
  addTap,
  clampTempo,
  faster,
  getTappedTempo,
  slower,
  TAPS_NEEDED,
  describeTaps,
} from "../../shared/music/tapped-tempo.js";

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

/** Accents enregistrés s'ils vont avec la mesure ; sinon, seul le premier temps est fort. */
export function getAccents(signature, saved) {
  const beats = TIME_SIGNATURES[signature] ?? TIME_SIGNATURES["4/4"];
  if (Array.isArray(saved) && saved.length === beats) return saved;
  return Array.from({ length: beats }, (_, beat) => (beat === 0 ? STRONG : NORMAL));
}

/** Toucher un temps : fort, puis normal, puis muet, puis fort. */
export const nextAccent = (accent) => (accent === MUTED ? STRONG : accent - 1);
