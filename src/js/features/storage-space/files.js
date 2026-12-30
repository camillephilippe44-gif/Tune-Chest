/**
 * Sons et vidéos gardés sur l'appareil, réunis dans une seule liste. Calcul pur, testé par
 * tests/unit/storage-space.test.mjs. Un fichier vaut `{ id, kind, name, size, date, length,
 * isAttached }`.
 */
export const SOUND = "sound";
export const VIDEO = "video";
export const BIGGEST = "biggest";
export const OLDEST = "oldest";

/** `bak` : le son d'avant une coupe, gardé pour l'annuler, prend aussi de la place. */
const fromSound = ({
  id,
  name,
  blob,
  bak: backup,
  t: date,
  dur: length,
  att = [],
  links = [],
}) => ({
  id,
  kind: SOUND,
  name,
  size: blob.size + (backup?.blob?.size || 0),
  date,
  length,
  isAttached: att.length + links.length > 0,
});

const fromVideo = ({ id, name, sz: size, t: date, dur: length, ls: lesson }) => ({
  id,
  kind: VIDEO,
  name,
  size,
  date,
  length,
  isAttached: Boolean(lesson),
});

export const listFiles = (recordings, videos) => [
  ...recordings.map(fromSound),
  ...videos.map(fromVideo),
];

const COMPARE = {
  [BIGGEST]: (a, b) => b.size - a.size,
  [OLDEST]: (a, b) => a.date - b.date,
};
/** `kind` vide : les sons et les vidéos. */
export const arrangeFiles = (files, { kind, order }) =>
  files.filter((file) => !kind || file.kind === kind).sort(COMPARE[order]);

export const sumSizes = (files) => files.reduce((total, { size }) => total + size, 0);
