/**
 * Concerts en option : l'organisateur n'a pas encore confirmé, et chacun dit s'il est disponible.
 * Calcul pur, testé par tests/unit/band.test.mjs.
 *
 * C'est un sondage de dates marqué `opt: 1`, avec en plus `lieu`, `adr`, `info`, `ct` (contact) et `rem`
 * (remplaçants) : une version plus ancienne de l'appli le montre donc comme un sondage, jamais comme
 * un concert sûr.
 */
import { ABSENT, COMING, CONCERT, DEFAULT_HOURS } from "./events.js";
import { NO, YES } from "./polls.js";

export const isOption = ({ opt }) => Boolean(opt);

/** Ceux de `names` qui n'ont pas répondu « Oui » pour cette date. */
export const listUnsure = ({ v: votes = {} }, dateId, names) =>
  names.filter((name) => votes[name]?.[dateId] !== YES);

/** La personne qui a noté l'option la valide ; un autre membre, si elle a quitté le groupe. */
export const canValidate = ({ by: author }, pseudo, names) =>
  !author || author === pseudo || !names.includes(author);

/** Une date changée devient une autre date : les réponses données pour l'ancienne ne valent plus. */
export function renewChangedDates(dates, previousDates, createId) {
  return dates.map((date) => {
    const previous = previousDates.find(({ id }) => id === date.id);
    const isSame = !previous || (previous.d === date.d && previous.h === date.h);
    return isSame ? date : { ...date, id: createId() };
  });
}

/**
 * Concert validé : les réponses « Oui » et « Non » deviennent « je viens » et « absent ». Il garde
 * l'identifiant de la date : les remplaçants déjà appelés le restent.
 */
export function toConcert(option, date) {
  const answers = Object.entries(option.v || {})
    .map(([name, votes]) => [name, votes[date.id]])
    .filter(([, answer]) => answer === YES || answer === NO)
    .map(([name, answer]) => [name, answer === YES ? COMING : ABSENT]);
  const concert = { id: date.id, ty: CONCERT, d: date.d, h: date.h || DEFAULT_HOURS[CONCERT] };
  for (const name of ["ti", "lieu", "adr", "info", "ct", "rem", "fol"])
    if (option[name]) concert[name] = option[name];
  const calls = (option.cal || []).filter(({ ev: eventId }) => eventId === date.id);
  if (calls.length) concert.cal = calls;
  if (answers.length) concert.rsvp = Object.fromEntries(answers);
  return concert;
}
