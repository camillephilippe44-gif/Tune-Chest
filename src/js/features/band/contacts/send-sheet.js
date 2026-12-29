/** Envoyer les fiches techniques : prépare un mail, que la personne relit et envoie elle-même. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { formatLongDay, toastWarning } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { listActive } from "../accounts/records.js";
import { listContactLines } from "../settings/settings.js";
import { render } from "../templates.js";
import { openContactsDialog } from "./contacts-dialog.js";
import { toMailLink, writeSheetMail } from "./links.js";

export function openSendSheet(band, event, refresh) {
  const sheets = listActive(band.fic);
  if (!sheets.length) {
    toastWarning("Ajoute d’abord une fiche technique.");
    openContactsDialog(band, refresh);
    return;
  }
  const contact = findEventContact(band, event);
  const { refs } = render("send-sheet");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.mail.value = contact?.ml || "";
  const chosen = new Set(sheets.length === 1 ? sheets : []);
  for (const sheet of sheets) {
    const { content, refs: row } = render("sheet-choice");
    row.name.textContent = sheet.n;
    row.isChosen.checked = chosen.has(sheet);
    row.isChosen.addEventListener("change", () => {
      if (row.isChosen.checked) chosen.add(sheet);
      else chosen.delete(sheet);
      prepare();
    });
    refs.sheets.append(content);
  }
  refs.mail.addEventListener("input", prepare);
  refs.write.addEventListener("click", (click) => {
    if (chosen.size) close();
    else {
      click.preventDefault();
      toastWarning("Choisis au moins une fiche.");
    }
  });
  prepare();

  function prepare() {
    const mail = writeSheetMail({
      bandName: band.name,
      contactName: contact?.n,
      sheets: sheets.filter((sheet) => chosen.has(sheet)),
      event: { day: formatLongDay(event.d), place: event.lieu },
      author: getFirstName(getMyPseudo()),
      details: listContactLines(band),
    });
    refs.write.href = toMailLink(refs.mail.value.trim(), mail);
  }
}

export const findEventContact = (band, { ct: contactId }) =>
  listActive(band.ctc).find(({ id }) => id === contactId);
