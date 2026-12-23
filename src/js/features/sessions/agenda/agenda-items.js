/** Ce que montre l'agenda : sessions datées, dates variables et sessions terminées. Logique pure. */
import { getCountry } from "../places.js";
import { addDays, findNextDate, startOfDay, toDayCode } from "../schedule.js";
import { CONCERTS, WHOLE_YEAR } from "../state.js";

export const isConcert = ({ kind }) => kind === "concert";

/**
 * Rend `{ days: [{ date, sessions }], undated, ended }`.
 * `filters` : voir `agenda` dans state.js.
 */
export function buildAgenda(sessions, filters, now = new Date()) {
  const { view, period, onlyMine } = filters;
  const showsAll = period === WHOLE_YEAR;
  const matching = sessions.filter(
    (session) => isConcert(session) === (view === CONCERTS) && matchesFilters(session, filters),
  );
  const items = matching.map((session) => ({ session, date: findNextDate(session, now) }));
  const limit = showsAll ? null : addDays(startOfDay(now), Number(period));
  const dated = items
    .filter(({ date }) => date && (!limit || date <= limit))
    .sort((a, b) => a.date - b.date || a.session.name.localeCompare(b.session.name));
  const withoutDate = items.filter(({ date }) => !date).map(({ session }) => session);
  const isOver = ({ freq }) => freq === "once";
  return {
    days: groupByDay(dated),
    undated: showsAll ? withoutDate.filter((session) => !isOver(session)) : [],
    ended: showsAll || onlyMine ? withoutDate.filter(isOver) : [],
  };
}

const matchesFilters = (session, { country, region, onlyMine }) =>
  (!country || getCountry(session.departement) === country) &&
  (!region || session.departement === region) &&
  (!onlyMine || session.isMember);

function groupByDay(dated) {
  const days = new Map();
  for (const { session, date } of dated) {
    const code = toDayCode(date);
    if (!days.has(code)) days.set(code, { date, sessions: [] });
    days.get(code).sessions.push(session);
  }
  return [...days.values()];
}
