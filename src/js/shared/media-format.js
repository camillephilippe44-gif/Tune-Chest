/** Durée et taille d'un son ou d'une vidéo, comme elles s'affichent. */
const MEGABYTE = 1048576;

/** Durée en secondes → « 3:07 ». */
export function formatDuration(seconds) {
  const total = Math.round(seconds || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** « 5.2 Mo », « 14 Mo » : une décimale en dessous de 10 Mo. */
export const formatMegabytes = (bytes) =>
  `${(bytes / MEGABYTE).toFixed(bytes >= 10 * MEGABYTE ? 0 : 1)} Mo`;
