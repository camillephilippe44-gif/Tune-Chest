/**
 * Filtres des frais. Calcul pur, testé par tests/unit/band-expense-groups.test.mjs.
 * `filters` : `{ who, kind, link, period: année ou mois, status, text }` ; vide = tout.
 */
import { splitWords } from "../../../core/tunes/titles.js";
import { CONCERT } from "../agenda/events.js";
import { DAY, EVENT, THEME } from "./expense-groups.js";

export const SETTLED = "settled";
export const ALL = "all";

/** Par défaut, seulement les frais qui restent à répartir. */
export const NO_FILTER = { who: "", kind: "", link: "", period: "", status: "", text: "" };

const LINKS = {
  concert: ({ kind, event }) => kind === EVENT && event.ty === CONCERT,
  rehearsal: ({ kind, event }) => kind === EVENT && event.ty !== CONCERT,
  theme: ({ kind }) => kind === THEME,
  none: ({ kind, name }) => kind === DAY || (kind === THEME && !name),
};

/** `getName` : nom affiché pour un musicien, celui qu'on écrit pour le chercher. */
export function filterExpenses(expenses, filters, readLink, getName = (name) => name) {
  const { who, kind, link: wantedLink, period, status } = filters;
  const words = splitWords(filters.text);
  return expenses.filter((expense) => {
    if (status !== ALL && Boolean(expense.rp) !== (status === SETTLED)) return false;
    if (who && expense.w !== who) return false;
    if (kind && expense.k !== kind) return false;
    if (period && !expense.d?.startsWith(period)) return false;
    const link = readLink(expense);
    if (wantedLink && !LINKS[wantedLink](link)) return false;
    return !words.length || matchesWords({ ...expense, w: getName(expense.w) }, link, words);
  });
}

function matchesWords({ w: who, n: comment, fm: from, to }, { event, name }, words) {
  const parts = [who, comment, from?.n, to?.n, event?.ti, event?.lieu, name];
  const text = splitWords(parts.filter(Boolean).join(" ")).join(" ");
  return words.every((word) => text.includes(word));
}

export const countFilters = (filters) =>
  Object.keys(NO_FILTER).filter((name) => filters[name].trim()).length;

/** Années puis mois où il y a des frais, les plus récents d'abord : `["2026", "2026-08"…]`. */
export function listPeriods(expenses) {
  const days = expenses.map(({ d }) => d).filter(Boolean);
  const list = (length) => [...new Set(days.map((day) => day.slice(0, length)))].sort().reverse();
  return { years: list(4), months: list(7) };
}
