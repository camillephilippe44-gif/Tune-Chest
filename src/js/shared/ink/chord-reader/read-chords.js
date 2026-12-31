/** Accords écrits au stylet → accords de l'appli, avec l'écriture apprise de la personne. */
import { readSymbols } from "../../music/chord-names.js";
import { getLearnedSigns } from "./learned-signs.js";
import { isStraight } from "../long-line.js";
import { readInk } from "./read-ink.js";

/** Ressemblance trop faible, par trait : mieux vaut ne rien écrire. */
const LEAST_LIKELY = 0.26;

/**
 * `usualChords` : accords attendus, tels qu'on les écrit ; `isSingle` : la place ne tient qu'un
 * accord. Rend `[]` si rien n'est lisible.
 */
export function readChords(strokes, { usualChords, isSingle }) {
  // Un trait droit seul ressemble à « % » : c'est un découpage, ou rien.
  if (strokes.length === 1 && isStraight(strokes[0])) return [];
  const [best] = readInk(strokes, { learned: getLearnedSigns(), usualChords, isSingle });
  if (!best || best.cost / strokes.length > LEAST_LIKELY) return [];
  return best.text.split(" ").map(readSymbols);
}
