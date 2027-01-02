/** Sets proposés à la création d'un set, et lecture des figures écrites à la main. */
import { CEILIDH_SETS } from "../../../../data/ceilidh-sets.js";

/** Rythmes proposés pour une figure. */
export const RHYTHMS = [
  "reel",
  "jig",
  "slide",
  "hornpipe",
  "polka",
  "slip jig",
  "waltz",
  "mazurka",
  "march",
  "barndance",
  "fling",
];

/** Les durées varient d'un endroit à l'autre : elles se changent dans le programme. */
export const KNOWN_SETS = CEILIDH_SETS.trim()
  .split("\n")
  .map((line) => line.split(" : "))
  .map(([name, figures]) => ({ name, figures: readFigures(figures) }));

/**
 * « reel 128, 3 x slip jig 48 » → `[{ rhythm, bars }]`. Accepte le rythme au pluriel, avant ou après
 * le nombre, et une figure par ligne ; ce qui n'est pas compris est ignoré.
 */
export function readFigures(text) {
  return text
    .toLowerCase()
    .split(/[,;+\n]/)
    .flatMap((part) => {
      const rhythm = listLongestFirst().find((name) => part.includes(name));
      const bars = Number(/\d{2,3}/.exec(part)?.[0]);
      if (!rhythm || !bars) return [];
      const count = Number(/(\d)\s*[x×]/.exec(part)?.[1] || 1);
      return Array.from({ length: count }, () => ({ rhythm, bars }));
    });
}
/** « slip jig » avant « jig ». */
function listLongestFirst() {
  return [...RHYTHMS].sort((a, b) => b.length - a.length);
}
