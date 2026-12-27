/** Fenêtre d'une fiche technique : son nom et le lien du PDF. */
import { openForm } from "../accounts/parts.js";
import { changeRecord, createRecord } from "../accounts/records.js";
import { render } from "../templates.js";
import { readWebLink } from "./links.js";

export function openSheetEditor(band, sheet, refresh) {
  const { refs } = render("sheet-editor");
  refs.name.value = sheet?.n || "";
  refs.link.value = sheet?.u || "";
  if (sheet) refs.view.href = sheet.u;
  else refs.viewLine.remove();
  openForm(refs, {
    record: sheet,
    refresh,
    read() {
      const name = refs.name.value.trim();
      const link = readWebLink(refs.link.value);
      if (!name) return "Écris le nom de la fiche.";
      return link ? { n: name, u: link } : "Colle le lien de la fiche : il commence par https://";
    },
    onSave(values) {
      if (sheet) changeRecord(sheet, values);
      else band.fic.push(createRecord(values));
    },
  });
}
