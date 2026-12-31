/** Signes écrits par la personne pour apprendre son écriture à l'appli, gardés sur l'appareil. */
import { readSetting, writeSetting } from "../../storage.js";

const KEY = "tc_hand";
/** Assez pour garder la forme d'un trait sans remplir le stockage. */
const MOST_POINTS = 24;

/** `[{ sign, strokes: [[[x, y]]] }]` */
export const getLearnedSigns = () => readSetting(KEY, []);
export const saveLearnedSigns = (signs) => writeSetting(KEY, signs.map(lighten));

const lighten = ({ sign, strokes }) => ({ sign, strokes: strokes.map(thin) });

function thin(points) {
  const step = Math.max(1, (points.length - 1) / (MOST_POINTS - 1));
  const count = Math.min(points.length, MOST_POINTS);
  return Array.from({ length: count }, (_, index) =>
    points[Math.round(index * step)].map(Math.round),
  );
}
