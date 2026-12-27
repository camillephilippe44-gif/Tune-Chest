/** Gabarits de l'onglet Musiciens. */
import { loadTemplates } from "../../shared/dom.js";
import list from "./musicians.html";
import catalogue from "./catalogue/catalogue.html";
import tunes from "./catalogue/tunes.html";
import views from "./catalogue/views.html";
import subscriptions from "./subscriptions/subscriptions.html";

export const render = loadTemplates(list + catalogue + tunes + views + subscriptions);

export function createNote(text) {
  const { note } = render("note").refs;
  note.textContent = text;
  return note;
}
