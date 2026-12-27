/** Fenêtre d'une répétition ou d'un concert. */
import { addOptions, openDialog, selectValue } from "../../../shared/dom.js";
import { confirmAction, notify, saveData } from "../../../bridges/common.js";
import { createId } from "../../../bridges/sharing.js";
import { render } from "../templates.js";
import { forgetEvent, updateLinkedSetlists } from "../setlists/versions.js";
import { listActive } from "../accounts/records.js";
import { mountChoice } from "../choice.js";
import { addToPhoneCalendar } from "./phone-calendar.js";
import { CONCERT, DEFAULT_HOURS, EVENT_TYPES, getCurrentDay, REHEARSAL } from "./events.js";

const OPTIONAL_FIELDS = ["ti", "lieu", "info", "h", "ct"];

/** Modifie `event`, ou crée une date de ce type si `event` est vide. */
export function openEventEditor(band, event, type, refresh) {
  const isNew = !event;
  const edited = event || { id: createId(), d: getCurrentDay(), h: DEFAULT_HOURS[type] };
  const initialType = type === CONCERT ? CONCERT : REHEARSAL;
  const { refs } = render("event-editor");
  const close = openDialog(refs.dialog);
  refs.heading.textContent = EVENT_TYPES[initialType];
  const typeChoice = mountChoice(refs.type, initialType);
  refs.title.value = edited.ti || "";
  refs.day.value = edited.d;
  refs.hour.value = edited.h || "";
  refs.place.value = edited.lieu || "";
  refs.info.value = edited.info || "";

  const contacts = listActive(band.ctc);
  addOptions(
    refs.contact,
    contacts.map(({ id, n: name }) => ({ value: id, label: name })),
  );
  selectValue(refs.contact, edited.ct);
  if (!contacts.length) refs.contactField.remove();

  refs.cancel.addEventListener("click", close);
  refs.save.addEventListener("click", save);
  refs.saveToCalendar.addEventListener("click", () => {
    if (save()) addToPhoneCalendar(band, edited);
  });

  /** Rend `false` s'il manque la date. */
  function save() {
    if (!refs.day.value) {
      notify("Choisis la date.");
      return false;
    }
    Object.assign(edited, {
      ty: typeChoice.getValue(),
      d: refs.day.value,
      h: refs.hour.value,
      ti: refs.title.value.trim(),
      lieu: refs.place.value.trim(),
      info: refs.info.value.trim(),
      ct: refs.contact.value,
    });
    for (const name of OPTIONAL_FIELDS) if (!edited[name]) delete edited[name];
    if (isNew) band.ev.push(edited);
    updateLinkedSetlists(band, edited);
    finish();
    return true;
  }

  if (isNew) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer cette date ?"))) return;
    band.ev = band.ev.filter((other) => other !== edited);
    forgetEvent(band, edited);
    finish();
  });

  function finish() {
    saveData();
    close();
    refresh();
  }
}
