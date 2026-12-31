/** Signes écrits par la personne pour apprendre son écriture à l'appli, gardés sur l'appareil. */
import { readSetting, removeSetting, writeSetting } from "../../storage.js";

const KEY = "tc_hand";
/** Écriture apprise avant : des signes pouvaient y perdre leur dernier trait, elle est ignorée. */
const VERSION = 2;
/** Exemples gardés pour chaque signe. */
const MOST_EXAMPLES = 4;
/** Assez pour garder la forme d'un trait sans remplir le stockage. */
const MOST_POINTS = 24;

/** `[{ sign, strokes: [[[x, y]]] }]` */
export function getLearnedSigns() {
  const { version, signs } = readSetting(KEY, {});
  return version === VERSION ? signs : [];
}

/** Un tour de plus s'ajoute aux précédents : les plus récents restent. */
export function addLearnedSigns(signs) {
  const known = [...getLearnedSigns(), ...signs.map(lighten)];
  const kept = known.filter(({ sign }, index) => {
    const later = known.slice(index + 1).filter((other) => other.sign === sign);
    return later.length < MOST_EXAMPLES;
  });
  writeSetting(KEY, { version: VERSION, signs: kept });
}

export const forgetLearnedSigns = () => removeSetting(KEY);

const lighten = ({ sign, strokes }) => ({ sign, strokes: strokes.map(thin) });

function thin(points) {
  const step = Math.max(1, (points.length - 1) / (MOST_POINTS - 1));
  const count = Math.min(points.length, MOST_POINTS);
  return Array.from({ length: count }, (_, index) =>
    points[Math.round(index * step)].map(Math.round),
  );
}
