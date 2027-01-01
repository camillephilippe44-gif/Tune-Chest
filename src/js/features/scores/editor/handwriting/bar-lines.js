/** Barres de mesure au stylet : reprises et mesures vides en trop. Aucun accès à l'écran. */
import { applyEdits, selectNote } from "../abc/score.js";
import { deleteBar } from "../operations/delete-bar.js";
import { listMeasures, readMeasure } from "./measures.js";

const BAR_LINE = /::|:*\[?\|+\]?:*/;
/** Toucher une barre passe de l'une à l'autre. */
const BAR_LINES = ["|", ":|", "|:", ":|:", "||"];
const LAST_BAR_LINE = "|]";

/** Barre suivante : simple, fin de reprise, début, les deux, double. `place` : `{ start, position }`. */
export function changeBar(score, { start, position }) {
  const written = score.abc.slice(start, position);
  const [barLine] = BAR_LINE.exec(written) || [""];
  if (!barLine) return null;
  const from = barLine === LAST_BAR_LINE ? 0 : BAR_LINES.indexOf(barLine);
  const text = written.replace(barLine, BAR_LINES[(from + 1) % BAR_LINES.length]);
  return {
    abc: applyEdits(score.abc, [{ start, end: position, text }]),
    selection: null,
    message: "Corrigé.",
  };
}

/** Enlève la mesure qui suit `position` si elle est vide. */
export function deleteBlankMeasure(score, position) {
  const index = score.notes.findIndex(({ start }) => start >= position - 1);
  const number = listMeasures(score).findIndex(({ first }) => first === index);
  if (number < 0 || readMeasure(score, number).written.length) return null;
  const result = deleteBar({ ...score, selection: selectNote(score.notes[index]) });
  // La place choisie serait un silence invisible.
  return result?.abc == null ? result : { ...result, selectNotes: undefined };
}
