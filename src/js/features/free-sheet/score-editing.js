/** Écrire les notes d'une portée dans l'éditeur de partition. */
import { saveData } from "../../bridges/common.js";
import { openBlockEditor } from "../../bridges/sheet.js";
import { FREE_SCORE } from "../../services/my-practice.js";
import { findSubject, getSheet, getSheetId } from "./subject.js";

const SEPARATOR = "|";

export function writeScoreBlock(editor, elementId) {
  const { title, scoreKey } = editor.getSubject();
  openBlockEditor({
    title,
    abc: editor.findElement(elementId).abc,
    place: getSheetId(scoreKey, FREE_SCORE) + SEPARATOR + elementId,
    onSave(abc) {
      const element = editor.findElement(elementId);
      if (!element) return;
      element.abc = abc;
      editor.update();
    },
  });
}

/** Brouillon repris à l'ouverture de l'appli ; rend faux si la portée n'existe plus. */
export function saveScoreBlock(place, abc) {
  const [id, elementId] = String(place).split(SEPARATOR);
  const element = getSheet(findSubject({ id })).e.find((other) => other.id === elementId);
  if (!element) return false;
  element.abc = abc;
  saveData();
  return true;
}
