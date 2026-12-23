/** Fenêtre d'une répétition ou d'un concert. */
import { openDialog } from "../../../shared/dom.js";
import { confirmAction, notify, saveData } from "../../../shared/legacy.js";
import { createId } from "../../../shared/legacy-sharing.js";
import { render } from "../templates.js";
import { mountChoice } from "../choice.js";
import { CONCERT, DEFAULT_HOURS, EVENT_TYPES, getCurrentDay, REHEARSAL } from "./events.js";

const OPTIONAL_FIELDS = ["ti", "lieu", "info", "h"];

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

  refs.cancel.addEventListener("click", close);
  refs.save.addEventListener("click", () => {
    if (!refs.day.value) {
      notify("Choisis la date.");
      return;
    }
    Object.assign(edited, {
      ty: typeChoice.getValue(),
      d: refs.day.value,
      h: refs.hour.value,
      ti: refs.title.value.trim(),
      lieu: refs.place.value.trim(),
      info: refs.info.value.trim(),
    });
    for (const name of OPTIONAL_FIELDS) if (!edited[name]) delete edited[name];
    if (isNew) band.ev.push(edited);
    finish();
  });

  if (isNew) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer cette date ?"))) return;
    band.ev = band.ev.filter((other) => other !== edited);
    finish();
  });

  function finish() {
    saveData();
    close();
    refresh();
  }
}
