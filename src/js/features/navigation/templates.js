import { loadTemplates } from "../../shared/dom.js";
import html from "./navigation.html";

export const render = loadTemplates(html);

/** Ajoute à un bouton le nombre d'éléments en attente, s'il y en a. */
export function addCount(button, count) {
  if (!count) return;
  const { content, refs } = render("count");
  refs.count.textContent = count;
  button.append(" ", content);
}
