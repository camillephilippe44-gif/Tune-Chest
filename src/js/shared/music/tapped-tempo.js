/** Tempo donné en tapant du doigt (métronome, « Écrire une partition »). Calcul pur. */
import { last } from "../lists.js";

const TEMPO = { min: 30, max: 300 };
/** Au-dessus de ce tempo, les boutons − et + avancent plus vite. */
const FAST_TEMPO = 160;

export const clampTempo = (tempo) => Math.max(TEMPO.min, Math.min(TEMPO.max, Math.round(tempo)));
export const slower = (tempo) => tempo - (tempo > FAST_TEMPO ? 4 : 2);
export const faster = (tempo) => tempo + (tempo >= FAST_TEMPO ? 4 : 2);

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

/** « ●●○○ », puis « ✓ » quand le tempo est connu. */
export const describeTaps = (taps) =>
  taps.length < TAPS_NEEDED ? "●".repeat(taps.length) + "○".repeat(TAPS_NEEDED - taps.length) : "✓";
