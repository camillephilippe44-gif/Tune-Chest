/** Ma partition ou ma grille libre sur ce titre : la toucher l'ouvre pour l'écrire. */
import { createSheetPreview, openMySheet } from "../../bridges/practice.js";
import { findMySheet, moveOldSheet } from "../../services/my-scores.js";
import { render } from "./templates.js";

export function createOwnSheet({ sheetsKey }, { key, name, redraw }, part) {
  const { content, refs } = render("practice-own-sheet");
  const place = { key, sheetsKey };
  refs.sheet.append(createSheetPreview(findMySheet(place, part)));
  refs.write.addEventListener("click", () => {
    moveOldSheet(place, part);
    openMySheet(sheetsKey, part, { title: name, isEditing: true, onClose: redraw });
  });
  return content;
}
