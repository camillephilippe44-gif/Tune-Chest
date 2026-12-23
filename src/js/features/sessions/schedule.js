/** Dates d'une session : quand elle a lieu, la prochaine fois, les annonces en cours. Logique pure. */

const FIRST_TO_LAST = { fr: ["", "1er", "2e", "3e", "4e", "dernier"] };
FIRST_TO_LAST.en = ["", "first", "second", "third", "fourth", "last"];
const LAST = 5;
const THURSDAY = 4;
const DAY_MS = 24 * 60 * 60 * 1000;
const ANNOUNCEMENT_DAYS = 14;

/** Phrases en deux langues : l'ordre des mots change trop pour une traduction mot à mot. */
const PHRASES = {
  fr: {
    weekly: (day) => `Tous les ${day}s`,
    monthly: (rank, day) => `Le ${rank} ${day} du mois`,
    once: (date) => `Le ${date}`,
    noDate: "Session ponctuelle",
    variable: "Dates variables",
    time: (time) => ` à ${time}`,
  },
  en: {
    weekly: (day) => `Every ${day}`,
    monthly: (rank, day) => `The ${rank} ${day} of the month`,
    once: (date) => date,
    noDate: "One-off session",
    variable: "Variable dates",
    time: (time) => ` at ${time}`,
  },
};
const LOCALES = { fr: "fr-FR", en: "en-GB" };

/** Jours de la semaine, dimanche en premier comme dans `Date.getDay()`. */
export function listWeekdays(language) {
  const aSunday = new Date(2023, 0, 1);
  return Array.from({ length: 7 }, (_, index) =>
    addDays(aSunday, index).toLocaleDateString(LOCALES[language], { weekday: "long" }),
  );
}
/** « 1er », « 2e »… « dernier », pour les sessions mensuelles. */
export const listRanks = (language) =>
  [1, 2, 3, 4, LAST].map((rank) => ({ value: rank, label: FIRST_TO_LAST[language][rank] }));

/** « Tous les jeudis à 20h30 » */
export function describeSchedule(session, language) {
  const phrases = PHRASES[language];
  const day = listWeekdays(language)[session.weekday ?? THURSDAY];
  const text = {
    weekly: () => phrases.weekly(day),
    monthly: () => phrases.monthly(FIRST_TO_LAST[language][session.nth || 1], day),
    once: () => (session.date ? phrases.once(formatDate(session.date, language)) : phrases.noDate),
  }[session.freq];
  const isExplained = Boolean(session.info);
  const when = text ? text() : isExplained ? "" : phrases.variable;
  return when + (session.heure ? phrases.time(session.heure) : "");
}

function formatDate(day, language) {
  const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  return new Date(`${day}T12:00:00`).toLocaleDateString(LOCALES[language], options);
}
/** « jeudi 24 décembre » */
export const formatDay = (date, language) =>
  date.toLocaleDateString(LOCALES[language], { weekday: "long", day: "numeric", month: "long" });

/** Date écrite « 2026-12-25 », comme sur le serveur. */
export function toDayCode(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`;
}

export function startOfDay(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}
export function addDays(date, count) {
  const moved = new Date(date);
  moved.setDate(moved.getDate() + count);
  return moved;
}

/** Prochaine date à partir de `from`, ou `null` : passée, ou dates variables. */
export function findNextDate(session, from = new Date()) {
  const today = startOfDay(from);
  const { freq, weekday, date } = session;
  if (freq === "once") {
    const day = date && new Date(`${date}T00:00:00`);
    return day && day >= today ? day : null;
  }
  if (weekday == null) return null;
  if (freq === "weekly") return addDays(today, (weekday - today.getDay() + 7) % 7);
  if (freq === "monthly") return findNextMonthly(weekday, session.nth || 1, today);
  return null;
}

function findNextMonthly(weekday, rank, today) {
  for (const monthsLater of [0, 1, 2]) {
    const day = findDayOfMonth(today.getFullYear(), today.getMonth() + monthsLater, weekday, rank);
    if (day >= today) return day;
  }
  return null;
}

/** Le 1er, 2e… ou dernier `weekday` d'un mois. */
function findDayOfMonth(year, month, weekday, rank) {
  if (rank >= LAST) {
    const lastDay = new Date(year, month + 1, 0);
    return addDays(lastDay, -((lastDay.getDay() - weekday + 7) % 7));
  }
  const firstDay = new Date(year, month, 1);
  return addDays(firstDay, ((weekday - firstDay.getDay() + 7) % 7) + 7 * (rank - 1));
}

/** Une annonce reste en haut jusqu'à sa date de fin, ou deux semaines. */
export function isActiveAnnouncement({ announce, until, created_at: createdAt }, now = new Date()) {
  if (!announce) return false;
  if (until) return new Date(`${until}T00:00:00`) >= startOfDay(now);
  return now - new Date(createdAt) < ANNOUNCEMENT_DAYS * DAY_MS;
}
