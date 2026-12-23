/** Gabarits des sessions et concerts. */
import { loadTemplates, setCssVariables } from "../../shared/dom.js";
import agenda from "./agenda/agenda.html";
import map from "./agenda/map.html";
import common from "./common/common.html";
import discussion from "./page/discussion.html";
import editor from "./page/editor.html";
import page from "./page/page.html";
import repertoire from "./repertoire/repertoire.html";
import shared from "./sessions.html";

export const render = loadTemplates(
  shared + agenda + map + page + discussion + editor + common + repertoire,
);

export function createNote(text) {
  const { note } = render("note").refs;
  note.textContent = text;
  return note;
}

/** Titre d'une partie de liste : « Dates variables », « Suites »… */
export function createHeading(text) {
  const { heading } = render("heading").refs;
  heading.textContent = text;
  return heading;
}

/** Barre « ← Session · nom », au-dessus d'une zone `body` à remplir. */
export function createTitleBar({ backLabel, symbol, title, loadingText, onBack }) {
  const { content, refs } = render("title-bar");
  refs.back.textContent = backLabel;
  refs.back.addEventListener("click", onBack);
  refs.symbol.textContent = symbol;
  refs.title.textContent = title;
  refs.loading.textContent = loadingText;
  return { content, body: refs.body };
}

/** Partie repliable d'une liste ; `color` : couleur du titre. */
export function createGroupHeader({ label, count, isOpen, color, onToggle }) {
  const { header, ...refs } = render("tune-group").refs;
  setCssVariables(header, { "--rc": color });
  header.classList.toggle("open", isOpen);
  refs.label.textContent = label;
  refs.count.textContent = count;
  header.addEventListener("click", onToggle);
  return header;
}
