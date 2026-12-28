/** Mes rappels pour présenter un titre : un nom, une date… Les autres membres ne les voient pas. */
import { changeMyReminder, getMyReminder } from "../../../services/my-sets.js";
import { openDialog } from "../../../shared/dom.js";
import { createRandomId } from "../../../shared/ids.js";
import { saveData } from "../../../bridges/common.js";
import { render } from "../templates.js";

/** Champ à placer dans une fenêtre. */
export function createReminderField(item) {
  const { content, refs } = render("reminder-field");
  refs.text.value = getMyReminder(item.uid);
  refs.text.addEventListener("input", () => {
    item.uid ||= createRandomId("x");
    changeMyReminder(item.uid, refs.text.value);
    saveData();
  });
  return content;
}

/** Setlist validée : on n'y change que ses propres rappels. */
export function openReminder(item, title, onClose) {
  const { refs } = render("reminder-dialog");
  const close = openDialog(refs.dialog, onClose);
  refs.title.textContent = title;
  refs.field.replaceWith(createReminderField(item));
  refs.done.addEventListener("click", close);
}
