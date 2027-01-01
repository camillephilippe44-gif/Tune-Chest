/**
 * Nom des fichiers du dossier commun : « Reel chez Tom ~mk2f9x1a.mp3 ». Le signe après « ~ » est le
 * numéro de l'enregistrement : chaque appli reconnaît ce qu'elle a déjà. Calculs purs, testés par
 * tests/unit/common-folder.test.mjs.
 */
const FORBIDDEN = /[^\p{L}\p{N} ,'’()&-]+/gu;
const NAMED = /^(.*?)\s*~([a-z0-9]+)(?: \d+| \(\d+\))?$/;
const EXTENSION = /\.(\w{2,5})$/;
const LONGEST_NAME = 60;

const AUDIO = ["mp3", "m4a", "wav", "aac", "ogg", "opus", "flac", "caf", "webm"];
const VIDEO = ["mp4", "mov", "m4v"];

/** `id` est une date en millisecondes ; écrite autrement, elle tient en huit signes. */
export function writeFileName({ id, name }, extension) {
  const label = name.replace(FORBIDDEN, " ").replace(/\s+/g, " ").trim().slice(0, LONGEST_NAME);
  const code = /^\d+$/.test(id) ? ` ~${Number(id).toString(36)}` : "";
  return `${label || "ReelMate"}${code}.${extension}`;
}

/** `{ name, id }` ; `id` est vide si le fichier ne vient pas de ReelMate. */
export function readFileName(fileName) {
  const base = fileName.replace(EXTENSION, "");
  const [, name = base, code] = NAMED.exec(base) || [];
  return { name: name.replace(/_+/g, " ").trim(), id: code ? String(parseInt(code, 36)) : "" };
}

/** `audio`, `video`, ou rien ; un enregistrement en WebM filmé garde le type donné par l'appareil. */
export function findSort({ name, type = "" }) {
  const [, extension = ""] = EXTENSION.exec(name.toLowerCase()) || [];
  if (type.startsWith("video/") || VIDEO.includes(extension)) return "video";
  return AUDIO.includes(extension) || type.startsWith("audio/") ? "audio" : "";
}

/** Les premiers fichiers qui tiennent dans `limit` octets ; toujours au moins un. */
export function takeBatch(items, limit) {
  let total = 0;
  const end = items.findIndex(({ size }, index) => {
    total += size;
    return index > 0 && total > limit;
  });
  return end < 0 ? items : items.slice(0, end);
}
