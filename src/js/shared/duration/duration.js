/** Durées, en secondes. Calcul pur, testé par tests/unit/setlist-duration.test.mjs. */
const SECONDS_IN_MINUTE = 60;
const MINUTES_IN_HOUR = 60;

/** 245 → « 4:05 ». */
export const formatDuration = (seconds) =>
  seconds ? `${toMinutes(seconds)}:${padSeconds(seconds)}` : "";
export const toMinutes = (seconds) => Math.floor(seconds / SECONDS_IN_MINUTE);
export const padSeconds = (seconds) => String(seconds % SECONDS_IN_MINUTE).padStart(2, "0");
export const toSeconds = (minutes, seconds) =>
  Number(minutes || 0) * SECONDS_IN_MINUTE + Math.min(59, Number(seconds || 0));

/** Durée longue : « 1 h 20 », « 4 min 30 s » ou « 15 s ». */
export function describeLongDuration(seconds) {
  const minutes = Math.round(seconds / SECONDS_IN_MINUTE);
  if (minutes >= MINUTES_IN_HOUR) {
    const rest = String(minutes % MINUTES_IN_HOUR).padStart(2, "0");
    return `${Math.floor(minutes / MINUTES_IN_HOUR)} h ${rest}`;
  }
  const parts = [
    seconds >= SECONDS_IN_MINUTE && `${toMinutes(seconds)} min`,
    (seconds % SECONDS_IN_MINUTE || !seconds) && `${seconds % SECONDS_IN_MINUTE} s`,
  ];
  return parts.filter(Boolean).join(" ");
}
