/** Tonalités des sets. Calcul pur, testé par tests/unit/band.test.mjs. */
import { transposeKeyName } from "../../../shared/music/transpose-abc.js";

/** « D / Bm » → ["D", "Bm"]. */
export const splitKeys = (keys) =>
  String(keys || "")
    .split(/\s*[/,+]\s*/)
    .filter(Boolean);

/** Tonalités sans répétition ni inconnue, comme « D maj / B min ». */
export const joinKeys = (keys) =>
  [...new Set(keys.filter((key) => key && key !== "?"))].join(" / ");

/** « F#m / Emix » → tonalité du morceau, et celles de ses parties (shared/music/tune-keys.js). */
export function readTuneKeys(keys) {
  const [key = "?", ...others] = splitKeys(keys);
  return others.length ? { key, pk: ["", ...others], parts: others.length + 1 } : { key };
}

/** « D maj / B min » → « D / Bm ». */
export const shortenKeys = (keys) =>
  splitKeys(keys)
    .map((key) => key.replace(/ maj$/, "").replace(/ min$/, "m"))
    .join(" / ");

/** Tonalités jouées avec un capo : « Em / A » au capo 2 → « Dm / G ». */
export const lowerKeys = (keys, capo) =>
  splitKeys(shortenKeys(keys))
    .map((key) => (capo ? transposeKeyName(key, -capo) : key))
    .join(" / ");
