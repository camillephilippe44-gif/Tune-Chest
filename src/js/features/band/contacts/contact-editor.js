/** Fenêtre d'un contact : salle, organisateur, sonorisateur… */
import { openForm } from "../accounts/parts.js";
import { changeRecord, createRecord } from "../accounts/records.js";
import { render } from "../templates.js";

/** Nom court enregistré → champ de la fenêtre. */
const FIELDS = { n: "name", r: "role", tel: "phone", ml: "mail", adr: "address", nt: "note" };

export function openContactEditor(band, contact, refresh) {
  const { refs } = render("contact-editor");
  for (const [name, field] of Object.entries(FIELDS)) refs[field].value = contact?.[name] || "";
  openForm(refs, {
    record: contact,
    refresh,
    read() {
      const entries = Object.entries(FIELDS).map(([name, field]) => [
        name,
        refs[field].value.trim(),
      ]);
      const values = Object.fromEntries(entries);
      return values.n ? values : "Écris le nom du contact.";
    },
    onSave(values) {
      if (contact) {
        changeRecord(contact, values);
        return;
      }
      const created = createRecord({});
      changeRecord(created, values);
      band.ctc.push(created);
    },
  });
}
