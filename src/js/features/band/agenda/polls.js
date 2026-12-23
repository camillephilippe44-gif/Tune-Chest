/**
 * Sondages de dates. Calcul pur, testé par tests/unit/band.test.mjs.
 *
 * Un sondage : `{ id, ty: r | c | s | a, ti: titre, by, at, o: dates, v: votes, done }`.
 * Une date : `{ id, d: jour, h: heure, d2: dernier jour }`. Les votes : `{ pseudo: { idDate: 0-2 } }`.
 */
export const YES = 2;
export const MAYBE = 1;
export const NO = 0;

const WEEK_DAYS = 7;

export const POLL_TYPES = {
  r: "🎶 Répétition",
  s: "🏕 Résidence",
  c: "🎤 Concert",
  a: "📌 Autre",
};
export const RESIDENCY = "s";
export const describePollType = ({ ty: type }) => POLL_TYPES[type] || "📌";

/** Réponses pour une date : `{ score, yes, maybe, no }`, avec les pseudos de chacun. */
export function countVotes({ v: votes = {} }, dateId) {
  const listVoters = (answer) =>
    Object.keys(votes).filter((pseudo) => votes[pseudo]?.[dateId] === answer);
  const yes = listVoters(YES);
  const maybe = listVoters(MAYBE);
  return { yes, maybe, no: listVoters(NO), score: yes.length * YES + maybe.length * MAYBE };
}

/** Enregistre une réponse ; la même réponse une deuxième fois la retire. */
export function vote(poll, pseudo, dateId, answer) {
  poll.v ??= {};
  const answers = (poll.v[pseudo] ??= {});
  if (answers[dateId] === answer) delete answers[dateId];
  else answers[dateId] = answer;
  if (!Object.keys(answers).length) delete poll.v[pseudo];
}

/** Dates à enregistrer : celles qui sont remplies, sans champ vide. */
export function cleanDates(dates, type) {
  return dates
    .filter(({ d: day }) => day)
    .map(({ id, d: day, h: hour, d2: lastDay }) => ({
      id,
      d: day,
      ...(hour && { h: hour }),
      ...(type === RESIDENCY && lastDay > day && { d2: lastDay }),
    }));
}

/** Date proposée ensuite : une semaine plus tard, à la même heure. */
export function suggestNextDate(previous) {
  if (!previous?.d) return { d: "", h: previous?.h || "", d2: "" };
  const date = new Date(`${previous.d}T12:00`);
  date.setDate(date.getDate() + WEEK_DAYS);
  return { d: date.toISOString().slice(0, 10), h: previous.h, d2: "" };
}
