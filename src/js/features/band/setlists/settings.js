/** Carte à dérouler sous le nom d'une setlist : date, lieu, notes, durées des présentations. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { createPresentationTimes } from "../../../bridges/band.js";
import { formatShortDay, saveData } from "../../../bridges/common.js";
import { describeEvent } from "../../../bridges/setlists.js";
import { CONCERT } from "../agenda/events.js";
import { linkToEvent } from "./versions.js";

/** Setlist, ou proposition, dont la carte est déroulée : elle le reste quand l'écran se redessine. */
let openId = null;

/** `refresh` redessine l'écran quand on referme : la durée totale et la date ont pu changer. */
export function mountDetails(refs, { band, edited, refresh }) {
  const description = describeEvent(edited);
  if (description) refs.summary.textContent = description;
  mountEvent(refs, band, edited);
  bindField(refs.notes, edited, "nt");
  refs.times.replaceWith(createPresentationTimes(edited));
  refs.details.open = openId === edited.id;
  refs.details.addEventListener("toggle", () => {
    const wasOpen = openId === edited.id;
    openId = refs.details.open ? edited.id : null;
    if (wasOpen && !refs.details.open) refresh();
  });
}

export function bindField(input, edited, name) {
  input.value = edited[name] || "";
  input.addEventListener("input", () => {
    edited[name] = input.value;
    saveData();
  });
}

/** Liée à un concert, la setlist prend sa date et son lieu. */
function mountEvent(refs, band, edited) {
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
    showDate();
  });
  showDate();
  bindField(refs.date, edited, "date");
  bindField(refs.place, edited, "lieu");

  function showDate() {
    refs.dateRow.hidden = Boolean(refs.event.value);
    refs.date.value = edited.date || "";
    refs.place.value = edited.lieu || "";
  }
}
