/** Durées, tailles et types de fichier, comme ils s'affichent. Testé par tests/unit/recorder.test.mjs. */
const MEGABYTE = 1048576;
const KILOBYTE = 1024;

/** Durée en secondes → « 3:07 ». */
export function formatDuration(seconds) {
  const total = Math.round(seconds || 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** « 5.2 Mo », « 14 Mo » : une décimale en dessous de 10 Mo. */
export const formatMegabytes = (bytes) =>
  `${(bytes / MEGABYTE).toFixed(bytes >= 10 * MEGABYTE ? 0 : 1)} Mo`;

export function formatSize(bytes) {
  if (bytes >= MEGABYTE) return formatMegabytes(bytes);
  return `${Math.max(1, Math.round(bytes / KILOBYTE))} ko`;
}

export const formatDate = (timestamp) => new Date(timestamp).toLocaleDateString("fr-FR");

export const isWav = ({ mime }) => /wav/.test(mime || "");
export const isMp3 = ({ mime }) => /mpeg|mp3/.test(mime || "");
export const isAac = ({ mime }) => /aac/.test(mime || "");

/** Extension du fichier partagé. */
export function getFileExtension({ mime }) {
  if (/wav/.test(mime)) return "wav";
  if (/aac/.test(mime)) return "aac";
  if (/mpeg/.test(mime)) return "mp3";
  if (/mp4|m4a/.test(mime)) return "m4a";
  return /ogg/.test(mime) ? "ogg" : "webm";
}
