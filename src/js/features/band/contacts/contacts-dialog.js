/** Fenêtre « Contacts et fiches techniques » du groupe. */
import { openDialog } from "../../../shared/dom.js";
import { createLine } from "../accounts/parts.js";
import { listActive } from "../accounts/records.js";
import { mountRemovedButton } from "../accounts/removed-dialog.js";
import { createMessage, render } from "../templates.js";
import { openContactEditor } from "./contact-editor.js";
import { openSheetEditor } from "./sheet-editor.js";

const LISTS = [
  { name: "ctc", icon: "📇", getAmount: () => null },
  { name: "fic", icon: "📄", getAmount: () => null },
];

export function openContactsDialog(band, refresh) {
  const { refs } = render("contacts-dialog");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.addContact.addEventListener("click", () => openContactEditor(band, null, draw));
  refs.addSheet.addEventListener("click", () => openSheetEditor(band, null, draw));
  draw();

  function draw() {
    const contacts = listActive(band.ctc).sort((a, b) => a.n.localeCompare(b.n));
    const sheets = listActive(band.fic);
    const contactLines = contacts.map((contact) =>
      createLine({
        title: contact.n,
        details: [contact.r, contact.tel, contact.ml],
        onOpen: () => openContactEditor(band, contact, draw),
      }),
    );
    const sheetLines = sheets.map((sheet) =>
      createLine({ title: `📄 ${sheet.n}`, onOpen: () => openSheetEditor(band, sheet, draw) }),
    );
    refs.contacts.replaceChildren(
      ...(contacts.length ? contactLines : [createMessage("Aucun contact.")]),
    );
    refs.sheets.replaceChildren(
      ...(sheets.length ? sheetLines : [createMessage("Aucune fiche technique.")]),
    );
    refs.removed.replaceChildren(...mountRemovedButton(band, LISTS, draw));
  }
}
