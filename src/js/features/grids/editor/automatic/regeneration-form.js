/** Formulaire « Regénérer les mesures sélectionnées ». */
import { render } from "../../templates.js";

export function createRegenerationForm(editor) {
  const { content, refs } = render("regeneration-form");
  const count = editor.listSelected().length;
  refs.title.textContent = `✨ Regénérer les ${count} mesures sélectionnées`;
  const mount = (button, options) =>
    button.addEventListener("click", () => editor.regenerate(options));
  mount(refs.simple, { isRich: false, hasSevenths: false });
  mount(refs.rich, { isRich: true, hasSevenths: false });
  mount(refs.colored, { isRich: true, hasSevenths: true });
  refs.cancel.addEventListener("click", () => {
    editor.form = null;
    editor.redraw();
  });
  return content;
}
