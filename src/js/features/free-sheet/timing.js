/** Accord placé sur une croche précise de la mesure. Aucun accès à l'écran. */
import { readChordTiming, writeChordTiming } from "../../shared/chord-timing.js";
import { readMeter } from "./meters.js";

const MAX_EIGHTHS = 5;
const MAX_BEATS = 3;

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

/** `change` reçoit et rend le décalage `{ eighths, beats }`. */
export function moveChord(chord, change) {
  const { name, color, ...shift } = readChordTiming(chord);
  const { eighths, beats } = change(shift);
  return writeChordTiming(name, clamp(eighths, MAX_EIGHTHS), clamp(beats, MAX_BEATS), color);
}

/** Fait commencer l'accord à la croche `target`. `index` : son temps parmi les `count` de la mesure. */
export function moveChordTo(chord, target, { index, count, meter }) {
  const { eighths, beat } = readMeter(meter);
  const distance = target - Math.round((index / count) * eighths);
  const beats = Math.trunc(distance / beat);
  return moveChord(chord, () => ({ eighths: distance - beats * beat, beats }));
}
