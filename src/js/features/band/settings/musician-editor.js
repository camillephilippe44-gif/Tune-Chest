/** Fenêtre d'un musicien : titulaire ou remplaçant, instruments, départ habituel, agenda Google. */
import { getFirstName } from "../first-names.js";
import { listRecentPlaces } from "../accounts/expenses.js";
import { openForm } from "../accounts/parts.js";
import { mountPlaceField } from "../accounts/place-field.js";
import { changeRecord } from "../accounts/records.js";
import { isCalendarAddress } from "../agenda/google-calendars.js";
import { mountChoice } from "../../../shared/choice.js";
import { mountPartChoice } from "../../../shared/musician-parts.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";

const HOLDER = "h";
const SUBSTITUTE = "s";

export function openMusicianEditor(band, musician, refresh) {
  const { refs } = render("musician-editor");
  const isMember = listPseudos(band).includes(musician.id);
  const role = mountChoice(refs.role, musician.sub ? SUBSTITUTE : HOLDER, showRole);
  showRole(role.getValue());
  const part = mountPartChoice(refs.part, musician);
  const doNothing = () => {};
  refs.name.textContent = getFirstName(musician.id);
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
    record: isMember ? null : musician,
    refresh,
    read() {
      const calendar = refs.calendar.value.trim();
      if (calendar && !isCalendarAddress(calendar))
        return "Écris une adresse d’agenda, par exemple prenom@gmail.com.";
      const sub = role.getValue() === SUBSTITUTE ? 1 : "";
      return {
        sub,
        ins: refs.instruments.value.trim(),
        ro: part.getValue(),
        dep: home.getPlace(),
        gc: calendar,
      };
    },
    onSave: (values) => changeRecord(musician, values),
  });

  function showRole(value) {
    refs.memberNote.hidden = !isMember || value !== SUBSTITUTE;
    refs.holderFields.hidden = value === SUBSTITUTE;
  }
}
