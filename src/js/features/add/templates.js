/** Gabarits de l'onglet Ajouter et de ses fenêtres. */
import { loadTemplates } from "../../shared/dom.js";
import dialogs from "./dialogs.html";
import screen from "./add.html";

export const render = loadTemplates(screen + dialogs);

export function createMessage(text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  return content;
}
