/** Dates en clair. */

const MINUTE_MS = 60000;
const HOUR = 60;
const DAY = 24 * HOUR;

/** « il y a 5 min », ou « le 22/12/2026 » après un jour. `date` : tout ce que `Date` sait lire. */
export function formatTimeAgo(date) {
  const minutes = Math.round((Date.now() - new Date(date)) / MINUTE_MS);
  if (minutes < 1) return "à l’instant";
  if (minutes < HOUR) return `il y a ${minutes} min`;
  if (minutes < DAY) return `il y a ${Math.round(minutes / HOUR)} h`;
  return `le ${new Date(date).toLocaleDateString("fr-FR")}`;
}
