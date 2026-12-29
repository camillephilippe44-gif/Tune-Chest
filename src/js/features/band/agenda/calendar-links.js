/** « Voir les agendas de chacun » : un lien par date qu'on est en train de choisir. */
import { getFirstName } from "../first-names.js";
import { formatShortDay } from "../../../bridges/common.js";
import { listMusicians } from "../accounts/expenses.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import { listCalendars, listWithoutCalendar, toCalendarsLink } from "./google-calendars.js";

/** Rend une fonction qui met les liens à jour ; rien ne s'affiche si aucun agenda n'est connu. */
export function mountCalendarLinks(place, band) {
  const calendars = listCalendars(band);
  if (!calendars.length) {
    place.remove();
    return () => {};
  }
  const { content, refs } = render("calendar-links");
  const missing = listWithoutCalendar(band, listMusicians(band, listPseudos(band)));
  refs.legend.textContent = calendars
    .map(({ dot, name }) => `${dot} ${getFirstName(name)}`)
    .join("  ");
  if (missing.length)
    refs.missing.textContent = `Agenda inconnu : ${missing.map(getFirstName).join(", ")}`;
  else refs.missing.remove();
  place.replaceChildren(content);
  return (days) => {
    const chosen = [...new Set(days.filter(Boolean))].sort();
    place.hidden = !chosen.length;
    refs.links.replaceChildren(...chosen.map((day) => createLink(calendars, day)));
  };
}

function createLink(calendars, day) {
  const { content, refs } = render("calendar-link");
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  refs.link.href = toCalendarsLink(calendars, day, timeZone);
  refs.day.textContent = formatShortDay(day);
  return content;
}
