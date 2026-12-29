/** Panneau du stylet : annoter librement, ou écrire les accords dans les cases. */
import { createPenTools } from "../../../shared/ink/pen.js";
import { isPenKnown } from "../../../shared/ink/known-pen.js";
import { ANNOTATE, NO_INK } from "../editor.js";
import { render } from "../templates.js";

const WITH_PEN = "Écris au stylet, fais défiler la feuille avec le doigt.";
const WITH_FINGER =
  "Écris au stylet ou au doigt. Les traits suivent les mesures quand tu les déplaces.";
const CHORDS_HELP =
  "Écris un accord dans chaque case. Mesure entière : « D », ou « D G » pour la couper en deux.";

export function createInkPanel(editor, pen, openInk) {
  const { refs } = render("ink-panel");
  const { inkMode } = editor.state;
  for (const button of refs.panel.querySelectorAll("[data-mode]")) {
    const { mode } = button.dataset;
    button.classList.toggle("on", mode === inkMode);
    button.addEventListener("click", () => openInk(mode));
  }
  refs.close.addEventListener("click", () => openInk(NO_INK));
  const isAnnotating = inkMode === ANNOTATE;
  if (isAnnotating) refs.tools.replaceWith(createPenTools(pen, editor.redraw));
  else refs.tools.remove();
  const annotationHelp = isPenKnown() ? WITH_PEN : WITH_FINGER;
  refs.help.textContent = isAnnotating ? annotationHelp : CHORDS_HELP;
  return refs.panel;
}
