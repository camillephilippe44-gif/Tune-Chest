/** Tonalités écrites « D maj », et tonalité propre à chaque partie. */
import { last } from "../../shared/lists.js";

export const UNKNOWN_KEY = "?";
const DEFAULT_MODE = "maj";

/** « D dor » donne `{ tonic: "D", mode: "dor" }`. */
export function splitKey(key) {
  const [tonic, mode] = String(key || UNKNOWN_KEY).split(" ");
  return { tonic: tonic || UNKNOWN_KEY, mode: mode || DEFAULT_MODE };
}

/**
 * Tonalités des parties après un changement. Une partie sans tonalité (`""`) suit la première.
 * Rend `undefined` quand toutes suivent la première.
 */
export function changePartKey(partKeys, index, key) {
  const keys = Array.from({ length: Math.max(partKeys?.length || 0, index + 1) }, (_, part) =>
    part === index ? key : partKeys?.[part] || "",
  );
  while (keys.length && !last(keys)) keys.pop();
  return keys.length ? keys : undefined;
}

const HALF_TONES_PER_TONE = 2;
const OCTAVE = 12;

/** « +2 tons ½ · 5 demi-tons » */
export function describeInterval(halfTones) {
  const size = Math.abs(halfTones);
  const tones = Math.floor(size / HALF_TONES_PER_TONE);
  const hasHalf = size % HALF_TONES_PER_TONE === 1;
  const whole = tones && `${tones} ${tones > 1 ? "tons" : "ton"}`;
  const name = [whole, hasHalf && (tones ? "½" : "½ ton")].filter(Boolean).join(" ");
  const sign = halfTones > 0 ? "+" : "−";
  const octave = size === OCTAVE ? " (octave)" : "";
  return `${sign}${name}${octave} · ${size} ${size > 1 ? "demi-tons" : "demi-ton"}`;
}
