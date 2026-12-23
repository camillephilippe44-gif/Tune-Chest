/** Question posée en quittant une grille modifiée. */
import { openDialog } from "../../../shared/dom.js";
import { render } from "../templates.js";

export function askBeforeLeaving({ onSave, onLeave }) {
  const { dialog, save, leave, stay } = render("leave").refs;
  const close = openDialog(dialog);
  const closeThen = (action) => () => {
    close();
    action();
  };
  save.addEventListener("click", closeThen(onSave));
  leave.addEventListener("click", closeThen(onLeave));
  stay.addEventListener("click", close);
}
