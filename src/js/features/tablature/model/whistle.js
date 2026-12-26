/**
 * Doigtés de tin whistle, écrits sous chaque note : six trous, du haut vers le bas. ● bouché,
 * ◐ à moitié bouché, ○ ouvert ; « + » : souffler plus fort (octave aiguë). Calcul seul.
 */
import { listNotes } from "./abc-notes.js";

/** Note la plus grave, tous les trous bouchés (62 = ré). Le low whistle a les mêmes doigtés. */
export const WHISTLES = {
  wd: { lowest: 62 },
  wc: { lowest: 60 },
};

const OCTAVE = 12;
const OCTAVE_SIGN = "~";
const MISSING_NOTE = "?";
const LINE_BREAK = "\\n";
/** Garde le « + » loin de la portée suivante. */
const EMPTY_LINE = "\u00a0";
/** Un doigté par demi-ton, depuis la note la plus grave. */
const FINGERINGS = [
  "●●●●●●",
  "●●●●●◐",
  "●●●●●○",
  "●●●●◐○",
  "●●●●○○",
  "●●●○○○",
  "●●◐○○○",
  "●●○○○○",
  "●◐○○○○",
  "●○○○○○",
  "○●●○○○",
  "○○○○○○",
  "○●●●●●+",
  "●●●●●◐+",
  "●●●●●○+",
  "●●●●◐○+",
  "●●●●○○+",
  "●●●○○○+",
  "●●◐○○○+",
  "●●○○○○+",
  "●◐○○○○+",
  "●○○○○○+",
  "◐○○○○○+",
  "○○○○○○+",
];

/** Doigté d'une note ; « ~ » : jouée une octave plus haut ou plus bas, faute de trou ; « ? » sinon. */
export function getFingering(pitch, whistle) {
  const step = pitch - WHISTLES[whistle].lowest;
  if (FINGERINGS[step]) return FINGERINGS[step];
  const moved = FINGERINGS[step + (step < 0 ? OCTAVE : -OCTAVE)];
  return moved ? OCTAVE_SIGN + moved : MISSING_NOTE;
}

/** Écrit chaque doigté sous sa note, un trou par ligne. */
export function addFingerings(abc, whistle) {
  const text = String(abc).replace(/\r/g, "");
  let result = "";
  let end = 0;
  for (const { position, pitch } of listNotes(text)) {
    const fingering = [...getFingering(pitch, whistle), EMPTY_LINE].join(LINE_BREAK);
    result += `${text.slice(end, position)}"_${fingering}"`;
    end = position;
  }
  return result + text.slice(end);
}
