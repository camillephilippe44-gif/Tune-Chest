/** Fenêtre « Infos de l'élève » : nom, instrument, niveau, mémo, suppression. */
import { openDialog } from "../../shared/dom.js";
import { confirmAction, notify, saveData } from "../../bridges/common.js";
import { updateFields } from "./lessons.js";
import { deleteSheet } from "./store.js";
import { render } from "./templates.js";

export function openStudentDialog(sheet, refresh) {
  const { refs } = render("student-dialog");
  const close = openDialog(refs.dialog);
  refs.name.value = sheet.name;
  refs.instrument.value = sheet.inst || "";
  refs.level.value = sheet.lvl || "";
  refs.memo.value = sheet.memo || "";
  if (sheet.sh) refs.remove.remove();
  else refs.sharedNotice.remove();

  refs.cancel.addEventListener("click", close);
  refs.save.addEventListener("click", () => {
    const name = refs.name.value.trim();
    if (!name) {
      notify("Écris le nom de l’élève.");
      return;
    }
    updateFields(sheet, {
      name,
      inst: refs.instrument.value.trim(),
      lvl: refs.level.value.trim(),
      memo: refs.memo.value.trim(),
    });
    saveData();
    close();
    refresh();
  });
  refs.remove.addEventListener("click", async () => {
    const question = `Supprimer la fiche de ${sheet.name} et tous ses cours ?`;
    if (!(await confirmAction(question))) return;
    deleteSheet(sheet);
    close();
    refresh();
  });
}
