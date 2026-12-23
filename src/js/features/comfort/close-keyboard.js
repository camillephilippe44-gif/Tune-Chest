/** Toucher la page ailleurs que dans un champ range le clavier, comme dans les applis de l'iPhone. */
import { getScreenRoot } from "../../bridges/common.js";

const WITHOUT_KEYBOARD = ["range", "checkbox", "radio"];
const FIELDS = "input, textarea, select, label";

export function closeKeyboardOnTap() {
  document.addEventListener(
    "click",
    ({ target }) => {
      const field = document.activeElement;
      if (!isTyping(field) || target === field) return;
      if (!getScreenRoot().contains(target) || target.closest?.(FIELDS)) return;
      const card = field.closest(".card");
      if (!card || card !== target.closest?.(".card")) field.blur();
    },
    true,
  );
}

const isTyping = (element) =>
  element?.matches("input, textarea") && !WITHOUT_KEYBOARD.includes(element.type);
