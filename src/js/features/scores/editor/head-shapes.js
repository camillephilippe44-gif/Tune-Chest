/** Double note : dessin de chacune de ses notes, et celle qui est sous le doigt. */
import { getPitch, isChord, listHeads } from "./abc/notes.js";
import { readNoteAt } from "./abc/score.js";

/** Dessins des notes jouées ensemble, dans l'ordre du texte ; vide pour une note simple. */
export function listHeadShapes(abc, note) {
  const written = readNoteAt(abc, note);
  if (!written || !isChord(written)) return [];
  const drawn = [...(note.element.abselem?.heads || [])]
    .filter(({ graphelem }) => graphelem)
    .sort((a, b) => a.pitch - b.pitch);
  const heads = listHeads(written);
  if (drawn.length !== heads.length) return [];
  const sorted = [...heads].sort((a, b) => getPitch(a) - getPitch(b));
  return heads.map((head) => drawn[sorted.indexOf(head)].graphelem);
}

/** Numéro de la note la plus proche de la hauteur `y` de l'écran ; `null` pour une note simple. */
export function findHeadAt(abc, note, y) {
  const distances = listHeadShapes(abc, note).map((shape) => {
    const { top, bottom } = shape.getBoundingClientRect();
    return Math.abs(y - (top + bottom) / 2);
  });
  return distances.length ? distances.indexOf(Math.min(...distances)) : null;
}
