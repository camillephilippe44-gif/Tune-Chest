/** Durée et taille d'un son ou d'une vidéo, comme elles s'affichent. */
const MEGABYTE = 1048576;
const GIGABYTE = 1024 * MEGABYTE;

/** Durée en secondes → « 3:07 ». */
export function formatDuration(seconds) {
  const total = Math.round(seconds || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** « 5.2 Mo », « 14 Mo », « 1.3 Go » : une décimale en dessous de 10 Mo. */
export function formatMegabytes(bytes) {
  if (bytes >= GIGABYTE) return `${(bytes / GIGABYTE).toFixed(1)} Go`;
  return `${(bytes / MEGABYTE).toFixed(bytes >= 10 * MEGABYTE ? 0 : 1)} Mo`;
}

/** Extension du fichier d'une vidéo. */
export function getVideoExtension(mime) {
  if (/webm/.test(mime)) return "webm";
  return /quicktime/.test(mime) ? "mov" : "mp4";
}
