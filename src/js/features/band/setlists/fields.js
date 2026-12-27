/** Nom, concert de l'agenda, date et lieu d'une setlist ou d'une proposition. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { addSetlistNote, createSetlistItems, openOwnTunesPicker } from "../../../bridges/band.js";
import { formatShortDay, saveData } from "../../../bridges/common.js";
import { openSongPicker } from "../../../bridges/setlists.js";
import { CONCERT } from "../agenda/events.js";
import { render } from "../templates.js";
import { openRepertoirePicker } from "./repertoire-picker.js";
import { linkToEvent } from "./versions.js";

/** Tout ce qui se modifie ; `edited` : la setlist, ou la proposition. */
export function createFields(band, edited, refresh) {
  const { content, refs } = render("setlist-fields");
  bindField(refs.name, edited, "name");
  mountEvent(refs, band, edited, refresh);
  refs.fromBand.addEventListener("click", () => openRepertoirePicker(band, edited, refresh));
  refs.ownTunes.addEventListener("click", () => openOwnTunesPicker(edited, refresh));
  refs.song.addEventListener("click", () => openSongPicker(edited, refresh));
  refs.note.addEventListener("click", () => addSetlistNote(edited, refresh));
  refs.items.append(...createSetlistItems(edited, refresh));
  if (edited.items.length) refs.empty.remove();
  return content;
}

function bindField(input, edited, name) {
  input.value = edited[name] || "";
  input.addEventListener("input", () => {
    edited[name] = input.value;
    saveData();
  });
}

/** Liée à un concert, la setlist prend sa date et son lieu. */
function mountEvent(refs, band, edited, refresh) {
  const concerts = band.ev
    .filter(({ ty: type }) => type === CONCERT)
    .sort((a, b) => b.d.localeCompare(a.d));
  const describe = ({ d: day, ti: title, lieu }) =>
    [formatShortDay(day), title || lieu].filter(Boolean).join(" · ");
  addOptions(
    refs.event,
    concerts.map((event) => ({ value: event.id, label: describe(event) })),
  );
  selectValue(refs.event, edited.ev);
  if (!concerts.length) refs.eventRow.remove();
  refs.event.addEventListener("change", () => {
    linkToEvent(
      edited,
      concerts.find(({ id }) => id === refs.event.value),
    );
    saveData();
    refresh();
  });
  if (refs.event.value) refs.dateRow.remove();
  bindField(refs.date, edited, "date");
  bindField(refs.place, edited, "lieu");
}
