/** Panneau du stylet pendant qu'on annote. */
import { createPenTools } from "../../../shared/ink/pen.js";
import { isPenKnown } from "../../../shared/ink/known-pen.js";
import { NO_INK } from "../editor.js";
import { render } from "../templates.js";

const WITH_PEN = "Écris au stylet, fais défiler la feuille avec le doigt.";
const WITH_FINGER =
  "Écris au stylet ou au doigt. Les traits suivent les mesures quand tu les déplaces.";
export function createInkPanel(editor, pen, openInk) {
  const { refs } = render("ink-panel");
  const { inkMode } = editor.state;
  for (const button of refs.panel.querySelectorAll("[data-mode]")) {
    const { mode } = button.dataset;
    button.classList.toggle("on", mode === inkMode);
    button.addEventListener("click", () => openInk(mode));
  }
  refs.close.addEventListener("click", () => openInk(NO_INK));
  refs.tools.replaceWith(createPenTools(pen, editor.redraw));
  refs.help.textContent = isPenKnown() ? WITH_PEN : WITH_FINGER;
  return refs.panel;
}
