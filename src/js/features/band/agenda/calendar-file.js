/** Une date du groupe au format iCalendar (.ics), lu par l'agenda des téléphones. Calcul pur. */
import { describeWhere, listConcertDetails } from "../../../core/concerts.js";
import { CONCERT } from "./events.js";

/** L'appli ne demande pas l'heure de fin. */
const USUAL_HOURS = 2;
const HOUR_MS = 3600000;
const DAY_MS = 24 * HOUR_MS;
/** Une ligne du fichier ne dépasse pas 75 octets ; la suite commence par une espace. */
const LONGEST_LINE = 74;

export function writeCalendarFile(event, bandName, now = new Date()) {
  const where = describeWhere(event);
  const details = [...listConcertDetails(event), event.info].filter(Boolean).join("\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ReelMate//Agenda//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@reelmate`,
    `DTSTAMP:${formatMoment(now)}Z`,
    ...listTimes(event),
    `SUMMARY:${escapeText(describeTitle(event, bandName))}`,
    where && `LOCATION:${escapeText(where)}`,
    details && `DESCRIPTION:${escapeText(details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.filter(Boolean).map(foldLine).join("\r\n")}\r\n`;
}

/** « Répétition · Titre (Groupe) » : ce qu'on lit d'un coup d'œil dans l'agenda. */
function describeTitle({ ty: type, ti: title }, bandName) {
  const name = type === CONCERT ? "Concert" : "Répétition";
  return `${name}${title ? ` · ${title}` : ""}${bandName ? ` (${bandName})` : ""}`;
}

/** Heure sans fuseau : celle qui est écrite, où que soit le téléphone. Sans heure : la journée. */
function listTimes({ d: day, h: hour }) {
  const start = new Date(`${day}T${hour || "00:00"}:00Z`);
  if (hour) {
    const end = new Date(start.getTime() + USUAL_HOURS * HOUR_MS);
    return [`DTSTART:${formatMoment(start)}`, `DTEND:${formatMoment(end)}`];
  }
  const nextDay = new Date(start.getTime() + DAY_MS);
  return [`DTSTART;VALUE=DATE:${formatDay(start)}`, `DTEND;VALUE=DATE:${formatDay(nextDay)}`];
}

const formatMoment = (date) => date.toISOString().slice(0, 19).replace(/[-:]/g, "");
const formatDay = (date) => formatMoment(date).slice(0, 8);

const escapeText = (text) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

function foldLine(line) {
  const encoder = new TextEncoder();
  let folded = "";
  let length = 0;
  for (const letter of line) {
    const size = encoder.encode(letter).length;
    if (length + size > LONGEST_LINE) {
      folded += "\r\n ";
      length = 1;
    }
    folded += letter;
    length += size;
  }
  return folded;
}
