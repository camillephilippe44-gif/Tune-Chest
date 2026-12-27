/**
 * Dates du groupe. Calcul pur, testé par tests/unit/band.test.mjs.
 * Une date : `{ id, ty: r | c, d: jour, h: heure, ti, lieu, info,
 * rem: remplaçants, rsvp: { pseudo: 0 | 1 }, nt }`, et les horaires de core/concerts.js.
 */
export const REHEARSAL = "r";
export const CONCERT = "c";
export const COMING = 1;
export const ABSENT = 0;

export const DEFAULT_HOURS = { [REHEARSAL]: "20:00", [CONCERT]: "20:30" };
export const EVENT_TYPES = { [REHEARSAL]: "🎶 Répétition", [CONCERT]: "🎤 Concert" };
export const describeEventType = ({ ty: type }) =>
  EVENT_TYPES[type === CONCERT ? CONCERT : REHEARSAL];

export const getCurrentDay = () => new Date().toISOString().slice(0, 10);

const getMoment = ({ d: day, h: hour = "" }) => day + hour;

/** Dates à venir (la plus proche d'abord) et passées (la plus récente d'abord). */
export function listEvents(events, today) {
  const sorted = [...events].sort((a, b) => getMoment(a).localeCompare(getMoment(b)));
  return {
    upcoming: sorted.filter(({ d: day }) => day >= today),
    past: sorted.filter(({ d: day }) => day < today).reverse(),
  };
}

export function listAnswers({ rsvp: answers = {} }) {
  const listWho = (answer) => Object.keys(answers).filter((pseudo) => answers[pseudo] === answer);
  return { coming: listWho(COMING), absent: listWho(ABSENT) };
}

/** Répond « je viens » ou « absent » ; la même réponse une deuxième fois la retire. */
export function answerEvent(event, pseudo, answer) {
  event.rsvp ??= {};
  if (event.rsvp[pseudo] === answer) delete event.rsvp[pseudo];
  else event.rsvp[pseudo] = answer;
}
