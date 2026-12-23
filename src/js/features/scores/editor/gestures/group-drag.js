/** Avec la souris : déplacer toutes les notes choisies, ou les copier avec la touche Alt. */
import { getSelectedIndex, listSelectedNotes, selectNote } from "../abc/score.js";
import { moveSelectionTo } from "../operations/move.js";
import { findDropTarget } from "./hit-test.js";
import { createCaret, fadeShapes, moveShapes, resetShapes } from "./moving-shapes.js";

const MIN_DISTANCE = 8;

export function createGroupDrag(session, { say }) {
  const caret = createCaret();
  let drag = null;

  return {
    get isActive() {
      return Boolean(drag);
    },
    /** Rend vrai si la note touchée commence le déplacement d'un groupe. */
    start(note, event) {
      const { score } = session;
      const isInside = score.selection && listSelectedNotes(score).includes(note);
      if (!event.altKey && !(isInside && score.selection.isRange)) return false;
      const { start } = note;
      if (!isInside) session.apply({ selection: selectNote(note) });
      const notes = listSelectedNotes(session.score);
      drag = {
        noteStart: start,
        notes,
        shapes: notes.flatMap(({ shapes }) => shapes),
        x: event.clientX,
        y: event.clientY,
        isCopy: event.altKey,
        isMoved: false,
        target: null,
      };
      return true;
    },
    move(event) {
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      if (!drag.isMoved && Math.hypot(x, y) < MIN_DISTANCE) return;
      drag.isMoved = true;
      drag.isCopy = event.altKey;
      moveShapes(drag.shapes, x, y);
      fadeShapes(drag.shapes);
      const { notes } = session.score;
      drag.target = findDropTarget(notes, event.clientX, event.clientY, drag.notes);
      caret.show(drag.target);
      say(
        drag.isCopy
          ? "⧉ Copie : relâche à l’endroit de la flèche bleue."
          : "↔ Relâche à l’endroit de la flèche bleue (Alt pour copier).",
      );
    },
    end(event) {
      const { isMoved, isCopy, target, shapes, noteStart } = drag;
      drag = null;
      caret.hide();
      resetShapes(shapes);
      if (isMoved) {
        const result = moveSelectionTo(session.score, target, { isCopy: isCopy || event.altKey });
        session.apply(result || { message: "" });
        return;
      }
      // Simple clic dans une sélection : seule la note touchée reste choisie.
      const { notes } = session.score;
      const index = getSelectedIndex({ notes, selection: { start: noteStart } });
      if (!isCopy && index >= 0) {
        session.apply({ selection: selectNote(notes[index]), isHeard: true });
      }
    },
  };
}
