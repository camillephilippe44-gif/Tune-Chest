/** Ma partition libre sur ce titre : la toucher l'ouvre pour l'écrire. */
import { createSheetPreview, openMyScore } from "../../bridges/practice.js";
import { getMyScore } from "../../services/my-scores.js";
import { render } from "./templates.js";

export function createFreeScore(_material, { key, name, redraw }) {
  const { content, refs } = render("practice-free-score");
  refs.sheet.append(createSheetPreview(getMyScore(key)));
  refs.write.addEventListener("click", () =>
    openMyScore(key, { title: name, isEditing: true, onClose: redraw }),
  );
  return content;
}
