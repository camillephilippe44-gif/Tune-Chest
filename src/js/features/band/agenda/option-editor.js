/** Fenêtre d'un concert en option : ses dates possibles, son lieu, son contact. */
import { addOptions, openDialog, selectValue } from "../../../shared/dom.js";
import { saveData, toastWarning } from "../../../bridges/common.js";
import { createId, getMyPseudo } from "../../../bridges/sharing.js";
import { listActive } from "../accounts/records.js";
import { logActivity, OPTION, POLL_CREATED } from "../activity.js";
import { render } from "../templates.js";
import { mountCalendarLinks } from "./calendar-links.js";
import { CONCERT } from "./events.js";
import { renewChangedDates } from "./options.js";
import { announceOption } from "./option-message.js";
import { cleanDates } from "./polls.js";
import { mountProposedDates } from "./proposed-dates.js";
import { mountVenueFields } from "./venue-fields.js";

/** Nom enregistré → champ de la fenêtre. */
const FIELDS = {
  ti: "title",
  lieu: "place",
  adr: "address",
  info: "info",
  ct: "contact",
  rem: "substitutes",
};

/** Modifie `option`, ou en crée une. */
export function openOptionEditor(band, option, refresh) {
  const { refs } = render("option-editor");
  const close = openDialog(refs.dialog);
  const contacts = listActive(band.ctc);
  addOptions(
    refs.contact,
    contacts.map(({ id, n: name }) => ({ value: id, label: name })),
  );
  if (!contacts.length) refs.contactField.hidden = true;
  for (const [name, field] of Object.entries(FIELDS)) refs[field].value = option?.[name] || "";
  selectValue(refs.contact, option?.ct);
  mountVenueFields(refs, band);
  const showCalendars = mountCalendarLinks(refs.calendars, band);
  const proposed = mountProposedDates(refs.dates, refs.addDate, {
    initialDates: option?.o,
    hasPeriod: () => false,
    onChange: (dates) => showCalendars(dates.map(({ d: day }) => day)),
  });
  refs.close.addEventListener("click", close);
  refs.save.addEventListener("click", save);

  function save() {
    const dates = cleanDates(proposed.getDates(), CONCERT);
    if (!dates.length) {
      toastWarning("Choisis la date.");
      return;
    }
    const edited = option || createOption();
    edited.o = renewChangedDates(dates, option?.o || [], createId);
    for (const [name, field] of Object.entries(FIELDS)) {
      const value = refs[field].value.trim();
      if (value) edited[name] = value;
      else delete edited[name];
    }
    if (!option) {
      band.polls.push(edited);
      logActivity(band, { action: POLL_CREATED, kind: OPTION, name: edited.ti || edited.lieu });
    }
    saveData();
    close();
    refresh();
    if (!option) announceOption(band, edited);
  }
}

const createOption = () => ({
  id: createId(),
  ty: CONCERT,
  opt: 1,
  v: {},
  by: getMyPseudo() || "",
  at: new Date().toISOString(),
});
