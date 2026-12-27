/**
 * Remplaçants du groupe. Calcul pur, testé par tests/unit/substitutes.test.mjs.
 *
 * Un remplaçant est un musicien de `band.mus` marqué `sub: 1` ; `uid` : son compte ReelMate, s'il
 * en a un. Il n'est jamais membre du groupe, et ne compte ni dans les frais ni dans les réponses.
 *
 * Ceux qui ont un compte sont invités par le serveur (server.js). Les autres sont notés sur la date
 * elle-même : `cal` = `[{ id, n: nom, ev: date, st: 1 disponible | 0 pas disponible }]`.
 */
import { listActive } from "../accounts/records.js";
import { ABSENT, CONCERT, listAnswers } from "../agenda/events.js";
import { NO } from "../agenda/polls.js";

export const INVITED = "invited";
export const AVAILABLE = "yes";
export const UNAVAILABLE = "no";
const ICONS = { [INVITED]: "⏳", [AVAILABLE]: "✅", [UNAVAILABLE]: "❌" };

export const isSubstitute = (musician) => Boolean(musician?.sub);
export const listSubstitutes = (band) => listActive(band.mus).filter(isSubstitute);

/** Date de l'agenda, ou date possible d'un concert en option : `{ event, holder, absent }`. */
export const describeEventTarget = (event) => ({
  event,
  holder: event,
  absent: listAnswers(event).absent,
});
/** La date garde son identifiant quand le concert est validé : l'invitation continue. */
export function describeOptionTarget(option, date) {
  const event = { id: date.id, ty: CONCERT, d: date.d, opt: 1 };
  if (date.h) event.h = date.h;
  for (const name of ["ti", "lieu", "adr", "info", "fol"]) {
    if (option[name]) event[name] = option[name];
  }
  const absent = Object.entries(option.v || {})
    .filter(([, votes]) => votes[date.id] === NO)
    .map(([name]) => name);
  return { event, holder: option, absent };
}

/** Date encore prévue ; rien si elle a été supprimée, changée ou pas retenue. */
export function findTarget(band, eventId) {
  const event = band.ev?.find(({ id }) => id === eventId);
  if (event) return describeEventTarget(event);
  for (const option of band.polls || []) {
    const date = option.opt && !option.done && option.o?.find(({ id }) => id === eventId);
    if (date) return describeOptionTarget(option, date);
  }
  return null;
}

/** Tous les appels d'une date : `{ name, status, row | note }`. `rows` : invitations du serveur. */
export function listCalls({ event, holder }, rows) {
  const online = rows
    .filter(({ event_id: eventId }) => eventId === event.id)
    .map((row) => ({ name: row.guest_pseudo || "?", status: row.status, row }));
  const noted = (holder.cal || [])
    .filter(({ ev: eventId }) => eventId === event.id)
    .map((note) => ({ name: note.n, status: getNotedStatus(note), note }));
  return [...online, ...noted];
}
function getNotedStatus({ st: answer }) {
  if (answer === undefined) return INVITED;
  return answer === ABSENT ? UNAVAILABLE : AVAILABLE;
}

export const describeCalls = (calls) =>
  calls.map(({ name, status }) => `${name} ${ICONS[status]}`).join(", ");

/** Remplaçant sans compte, prévenu par message. */
export function noteCall({ event, holder }, name) {
  const id = `${event.id}:${name}`;
  if (holder.cal?.some((note) => note.id === id)) return;
  holder.cal = [...(holder.cal || []), { id, n: name, ev: event.id }];
}
export function removeNotedCall({ holder }, note) {
  holder.cal = (holder.cal || []).filter(({ id }) => id !== note.id);
  if (!holder.cal.length) delete holder.cal;
}
