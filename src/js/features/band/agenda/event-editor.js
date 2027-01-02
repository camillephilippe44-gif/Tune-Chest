/** Fenêtre d'une répétition ou d'un concert. */
import { addOptions, openDialog, selectValue } from "../../../shared/dom.js";
import { confirmAction, notify, saveData } from "../../../bridges/common.js";
import { createId } from "../../../bridges/sharing.js";
import { render } from "../templates.js";
import { forgetEvent, updateLinkedSetlists } from "../setlists/versions.js";
import { listActive } from "../accounts/records.js";
import { openCallDialog } from "../substitutes/call-dialog.js";
import { describeEventTarget, findTarget } from "../substitutes/substitutes.js";
import { mountChoice } from "../../../shared/choice.js";
import { mountCalendarLinks } from "./calendar-links.js";
import { addToPhoneCalendar } from "./phone-calendar.js";
import { mountUsualHours } from "./usual-hours.js";
import { mountVenueFields } from "./venue-fields.js";
import { CONCERT, DEFAULT_HOURS, EVENT_TYPES, getCurrentDay, REHEARSAL } from "./events.js";

/** Nom enregistré → champ de la fenêtre. */
const TEXT_FIELDS = {
  ti: "title",
  h: "hour",
  hg: "getIn",
  hb: "soundcheck",
  dur: "duration",
  lieu: "place",
  adr: "address",
  info: "info",
  rem: "substitutes",
};

/**
 * Modifie `event`, ou crée une date de ce type si `event` est vide ; `suggestion` : jour et lieu déjà
 * connus d'une nouvelle date.
 */
export function openEventEditor(band, event, type, refresh, suggestion = {}) {
  const isNew = !event;
  const newEvent = { d: getCurrentDay(), h: DEFAULT_HOURS[type], ...suggestion };
  const edited = event || { id: createId(), ...newEvent };
  const initialType = type === CONCERT ? CONCERT : REHEARSAL;
  const { refs } = render("event-editor");
  const close = openDialog(refs.dialog);
  refs.heading.textContent = EVENT_TYPES[initialType];
  const typeChoice = mountChoice(refs.type, initialType, showType);
  refs.day.value = edited.d;
  for (const [name, field] of Object.entries(TEXT_FIELDS)) refs[field].value = edited[name] || "";
  refs.hasSession.checked = Boolean(edited.ses);
  mountVenueFields(refs, band);
  mountUsualHours(refs);

  const contacts = listActive(band.ctc);
  addOptions(
    refs.contact,
    contacts.map(({ id, n: name }) => ({ value: id, label: name })),
  );
  selectValue(refs.contact, edited.ct);
  if (!contacts.length) refs.contactField.remove();

  const showCalendars = mountCalendarLinks(refs.calendars, band);
  refs.day.addEventListener("input", updateCalendars);
  refs.day.addEventListener("change", updateCalendars);
  showType();

  refs.cancel.addEventListener("click", close);
  refs.save.addEventListener("click", save);
  refs.saveToCalendar.addEventListener("click", () => {
    if (save()) addToPhoneCalendar(band, edited);
  });

  /** Get-in, balances et temps de jeu : seulement pour un concert. */
  function showType() {
    const isConcert = typeChoice.getValue() === CONCERT;
    refs.concertPart.hidden = !isConcert;
    refs.hourName.textContent = isConcert ? "Heure du concert" : "Heure";
    updateCalendars();
  }

  /** Seulement pour un concert. */
  function updateCalendars() {
    showCalendars(typeChoice.getValue() === CONCERT ? [refs.day.value] : []);
  }

  /** Rend `false` s'il manque la date. */
  function save() {
    if (!refs.day.value) {
      notify("Choisis la date.");
      return false;
    }
    Object.assign(edited, {
      ty: typeChoice.getValue(),
      d: refs.day.value,
      ct: refs.contact.value,
      ses: refs.hasSession.checked ? 1 : 0,
    });
    for (const [name, field] of Object.entries(TEXT_FIELDS))
      edited[name] = refs[field].value.trim();
    for (const name of [...Object.keys(TEXT_FIELDS), "ct", "ses"]) {
      if (!edited[name]) delete edited[name];
    }
    if (isNew) band.ev.push(edited);
    updateLinkedSetlists(band, edited);
    finish();
    return true;
  }

  if (isNew || edited.d < getCurrentDay()) refs.callSubstitute.remove();
  refs.callSubstitute.addEventListener("click", () => {
    const getTarget = () => findTarget(band, edited.id) || describeEventTarget(edited);
    if (save()) openCallDialog(band, getTarget, refresh);
  });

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
