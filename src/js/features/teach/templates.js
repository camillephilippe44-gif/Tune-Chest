/** Gabarits de l'espace Enseignement, et les petits morceaux communs à plusieurs écrans. */
import { loadTemplates } from "../../shared/dom.js";
import dialogs from "./dialogs.html";
import screens from "./teach.html";
import { isTeacherOf } from "./store.js";

export const render = loadTemplates(screens + dialogs);

/** Nom court d'une fiche dans les listes : l'élève, ou le professeur quand on est l'élève. */
export const getSheetLabel = (sheet) =>
  isTeacherOf(sheet) ? `🎓 ${sheet.name}` : `🎻 ${sheet.prof || "?"}`;

/** Carte de message quand une liste est vide. */
export function createEmptyMessage(text) {
  const { content, refs } = render("empty");
  refs.text.textContent = text;
  return content;
}
export function createHeading(text) {
  const { content, refs } = render("heading");
  refs.text.textContent = text;
  return content;
}
