/** Tonalités et durées des sets. Calcul pur, testé par tests/unit/band.test.mjs. */
const SECONDS_IN_MINUTE = 60;

/** « D / Bm » → ["D", "Bm"]. */
export const splitKeys = (keys) =>
  String(keys || "")
    .split(/\s*[/,+]\s*/)
    .filter(Boolean);

/** Tonalités sans répétition ni inconnue, comme « D maj / B min ». */
export const joinKeys = (keys) =>
  [...new Set(keys.filter((key) => key && key !== "?"))].join(" / ");

/** « D maj / B min » → « D / Bm ». */
export const shortenKeys = (keys) =>
  splitKeys(keys)
    .map((key) => key.replace(/ maj$/, "").replace(/ min$/, "m"))
    .join(" / ");

/** Durée en secondes → « 4:05 ». */
export const formatDuration = (seconds) =>
  seconds ? `${toMinutes(seconds)}:${padSeconds(seconds)}` : "";
export const toMinutes = (seconds) => Math.floor(seconds / SECONDS_IN_MINUTE);
export const padSeconds = (seconds) => String(seconds % SECONDS_IN_MINUTE).padStart(2, "0");
export const toSeconds = (minutes, seconds) =>
  Number(minutes || 0) * SECONDS_IN_MINUTE + Math.min(59, Number(seconds || 0));
