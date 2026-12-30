/** Haut de la fenêtre : fermer, taille du texte, et les deux boutons du stylet pendant l'écriture. */
import { areDiagramsShown, toggleDiagrams } from "../../bridges/diagrams.js";
import { ANNOTATE, NO_INK, WRITE_CHORDS } from "./editor.js";
import { render } from "./templates.js";
import { zoomText } from "./text-size.js";

/** `actions` : `{ canWrite, close, draw, openInk, toggleEditing }`. */
export function createHeader(subject, { state }, actions) {
  const { canWrite, close, draw, openInk, toggleEditing } = actions;
  const { isEditing: isWriting, inkMode, selection } = state;
  const { content, refs } = render(isWriting ? "writing-header" : "reading-header");
  refs.close.addEventListener("click", close);
  refs.title.textContent = subject.title;
  refs.toggleEditing.addEventListener("click", toggleEditing);
  if (!canWrite) refs.toggleEditing.remove();
  if (!isWriting) {
    if (subject.scoreKey) refs.diagrams.remove();
    refs.diagrams.classList.toggle("p", areDiagramsShown());
    refs.diagrams.addEventListener("click", () => {
      toggleDiagrams();
      draw();
    });
    for (const button of content.querySelectorAll("[data-zoom]")) {
      button.addEventListener("click", () => {
        zoomText(Number(button.dataset.zoom));
        draw();
      });
    }
    return content;
  }
  if (subject.scoreKey) refs.recognition.remove();
  // Pendant l'écriture d'une mesure, ces boutons sont dans le panneau.
  if (selection?.barIndex != null && !state.span) refs.undoButtons.remove();
  for (const [button, mode] of [
    [refs.pen, ANNOTATE],
    [refs.recognition, WRITE_CHORDS],
  ]) {
    button.classList.toggle("p", inkMode === mode);
    button.addEventListener("click", () => openInk(inkMode === mode ? NO_INK : mode));
  }
  return content;
}
