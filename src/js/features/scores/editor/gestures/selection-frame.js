/** Avec la souris : un cadre tiré autour de plusieurs notes les choisit. */
import { setCssVariables } from "../../../../shared/dom.js";
import { selectRange } from "../abc/score.js";
import { render } from "../templates.js";
import { listNotesInside } from "./hit-test.js";

const MIN_SIZE = 6;

export function createSelectionFrame(session) {
  const { frame } = render("selection-frame").refs;
  let origin = null;

  function resize({ clientX, clientY }) {
    setCssVariables(frame, {
      "--x": `${Math.min(origin.x, clientX)}px`,
      "--y": `${Math.min(origin.y, clientY)}px`,
      "--width": `${Math.abs(clientX - origin.x)}px`,
      "--height": `${Math.abs(clientY - origin.y)}px`,
    });
  }
  return {
    get isActive() {
      return Boolean(origin);
    },
    start(event) {
      origin = { x: event.clientX, y: event.clientY };
      resize(event);
      document.body.append(frame);
    },
    move: resize,
    /** Rend vrai si des notes ont été choisies. */
    end() {
      const bounds = frame.getBoundingClientRect();
      origin = null;
      frame.remove();
      if (bounds.width < MIN_SIZE && bounds.height < MIN_SIZE) return false;
      const { notes } = session.score;
      const inside = listNotesInside(notes, bounds);
      if (!inside.length) return false;
      const first = notes.indexOf(inside[0]);
      const last = notes.indexOf(inside[inside.length - 1]);
      session.apply({
        selection: selectRange(notes, first, last),
        message:
          inside.length > 1 ? `${inside.length} notes sélectionnées : 🗑 pour les supprimer.` : "",
      });
      return true;
    },
  };
}
