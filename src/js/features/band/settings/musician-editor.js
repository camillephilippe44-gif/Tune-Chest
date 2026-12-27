/** Fenêtre d'un musicien : instruments, départ habituel, agenda Google. */
import { listRecentPlaces } from "../accounts/expenses.js";
import { openForm } from "../accounts/parts.js";
import { mountPlaceField } from "../accounts/place-field.js";
import { changeRecord } from "../accounts/records.js";
import { isCalendarAddress } from "../agenda/google-calendars.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";

export function openMusicianEditor(band, musician, refresh) {
  const { refs } = render("musician-editor");
  const doNothing = () => {};
  refs.name.textContent = musician.id;
  refs.instruments.value = musician.ins || "";
  refs.calendar.value = musician.gc || "";
  const home = mountPlaceField(refs.home, refs.homePlaces, {
    place: musician.dep,
    recentPlaces: listRecentPlaces(band),
    onChoose: doNothing,
    onType: doNothing,
  });
  openForm(refs, {
    // Un membre du groupe se retire dans « Gérer les membres ».
    record: listPseudos(band).includes(musician.id) ? null : musician,
    refresh,
    read() {
      const calendar = refs.calendar.value.trim();
      if (calendar && !isCalendarAddress(calendar))
        return "Écris une adresse d’agenda, par exemple prenom@gmail.com.";
      return { ins: refs.instruments.value.trim(), dep: home.getPlace(), gc: calendar };
    },
    onSave: (values) => changeRecord(musician, values),
  });
}
