/** Métronome : mesures, tempos et accents. Calcul pur, testé par tests/unit/metronome.test.mjs. */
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

export const PRESETS = [
  { name: "Reel", signature: "4/4", tempo: 112 },
  { name: "Jig", signature: "6/8", tempo: 127 },
  { name: "Slip jig", signature: "9/8", tempo: 96 },
  { name: "Hornpipe", signature: "4/4", tempo: 90 },
  { name: "Polka", signature: "2/4", tempo: 136 },
  { name: "Slide", signature: "12/8", tempo: 136 },
  { name: "Valse", signature: "3/4", tempo: 150 },
  { name: "Mazurka", signature: "3/4", tempo: 140 },
  { name: "Marche", signature: "4/4", tempo: 100 },
  { name: "Slow air", signature: "3/4", tempo: 60 },
];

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
