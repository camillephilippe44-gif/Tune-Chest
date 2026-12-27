/**
 * Agendas Google des musiciens, réunis dans une même page de Google. Calcul pur, testé.
 *
 * L'appli ne lit aucun agenda : elle ouvre Google, qui montre à chacun seulement ce que les autres
 * partagent avec son compte. L'adresse de l'agenda est écrite dans `band.mus` (`gc`).
 */
import { listActive } from "../accounts/records.js";

/** Couleurs de Google Agenda et leur pastille. Sans le rouge : 🔴 est un symbole de l'appli. */
const COLORS = [
  { code: "#3F51B5", dot: "🔵" },
  { code: "#0B8043", dot: "🟢" },
  { code: "#F4511E", dot: "🟠" },
  { code: "#8E24AA", dot: "🟣" },
  { code: "#F6BF26", dot: "🟡" },
  { code: "#795548", dot: "🟤" },
  { code: "#616161", dot: "⚫" },
];
const PAGE = "https://calendar.google.com/calendar/embed";
const ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isCalendarAddress = (text) => ADDRESS.test(text);

export const listCalendars = (band) =>
  listActive(band.mus)
    .filter(({ gc: address }) => address)
    .map(({ id: name, gc: address }, index) => ({
      name,
      address,
      ...COLORS[index % COLORS.length],
    }));

export const listWithoutCalendar = (band, names) => {
  const known = listCalendars(band).map(({ name }) => name);
  return names.filter((name) => !known.includes(name));
};

/** Page de Google qui réunit ces agendas, à partir de ce jour. */
export function toCalendarsLink(calendars, day, timeZone) {
  const page = new URL(PAGE);
  for (const { address, code } of calendars) {
    page.searchParams.append("src", address);
    page.searchParams.append("color", code);
  }
  const compactDay = day.replace(/-/g, "");
  page.searchParams.set("mode", "AGENDA");
  page.searchParams.set("dates", `${compactDay}/${compactDay}`);
  page.searchParams.set("ctz", timeZone);
  return page.href;
}
