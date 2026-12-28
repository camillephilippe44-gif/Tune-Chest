/**
 * Frais rangés par concert, par musicien ou par mois. Calcul pur, testé par
 * tests/unit/band-expense-groups.test.mjs.
 *
 * Un frais est lié à une date de l'agenda (`ev`) ou à un thème (`th` : site internet…). Un trajet sans
 * lien se range par jour, avec les autres frais du même jour.
 */
import { addUp } from "./money.js";
import { TRIP } from "./expenses.js";

export const BY_EVENT = "e";
export const BY_MUSICIAN = "w";
export const BY_MONTH = "m";
export const NO_GROUP = "l";

/** Sortes de groupes. */
export const EVENT = "event";
export const DAY = "day";
export const THEME = "theme";
export const MUSICIAN = "musician";
export const MONTH = "month";

export const findEvent = (band, { ev: eventId }) =>
  eventId ? band.ev?.find(({ id }) => id === eventId) : undefined;

/** Rend la fonction qui dit à quoi se rattache un frais : `{ kind, key, event, day, name }`. */
export function createLinkReader(band, expenses) {
  const isUnlinked = (expense) => !expense.th && !findEvent(band, expense);
  const tripDays = new Set(
    expenses.filter((expense) => expense.k === TRIP && isUnlinked(expense)).map(({ d }) => d),
  );
  return (expense) => {
    const event = findEvent(band, expense);
    if (event) return { kind: EVENT, key: `e:${event.id}`, event };
    const { th: name = "", d: day } = expense;
    if (!name && tripDays.has(day)) return { kind: DAY, key: `d:${day}`, day };
    return { kind: THEME, key: `t:${name}`, name };
  };
}

const READERS = {
  [BY_MUSICIAN]: ({ w: name }) => ({ kind: MUSICIAN, key: `w:${name}`, name }),
  [BY_MONTH]: ({ d: day = "" }) => ({ kind: MONTH, key: `m:${day.slice(0, 7)}`, day }),
};

/**
 * Groupes `{ kind, key, event, day, name, items, total, shares }`, le plus récent d'abord ;
 * `shares` : ce que chacun a payé. `expenses` : du plus récent au plus ancien.
 */
export function groupExpenses(expenses, grouping, readLink) {
  const read = READERS[grouping] || readLink;
  const groups = new Map();
  for (const expense of expenses) {
    const link = read(expense);
    if (!groups.has(link.key)) groups.set(link.key, { ...link, items: [] });
    groups.get(link.key).items.push(expense);
  }
  const complete = [...groups.values()].map((group) => ({
    ...group,
    total: addUp(group.items.map(({ c }) => c)),
    shares: listShares(group.items),
  }));
  if (grouping === BY_MUSICIAN) return complete.sort((a, b) => a.name.localeCompare(b.name));
  return complete.sort((a, b) => getLastDay(b).localeCompare(getLastDay(a)));
}

const getLastDay = ({ event, items }) => event?.d || items[0].d || "";

/** Ce que chacun a payé, par ordre alphabétique : `[{ n: nom, c: centimes }]`. */
function listShares(expenses) {
  const amounts = new Map();
  for (const { w: name, c } of expenses) amounts.set(name, (amounts.get(name) || 0) + c);
  return [...amounts].map(([n, c]) => ({ n, c })).sort((a, b) => a.n.localeCompare(b.n));
}

/**
 * Tableau : une ligne par groupe, une somme par musicien de `names`, et les totaux.
 * Rend `{ rows: [{ group, amounts, total }], totals, total }` ; une case sans frais vaut `null`.
 */
export function tabulate(groups, names) {
  const rows = groups.map((group) => ({
    group,
    amounts: names.map((name) => group.shares.find(({ n }) => n === name)?.c ?? null),
    total: group.total,
  }));
  return {
    rows,
    totals: names.map((_, index) => addUp(rows.map(({ amounts }) => amounts[index]))),
    total: addUp(rows.map(({ total }) => total)),
  };
}

/** Lieux d'arrivée des trajets, sans doublon : le nom d'un jour sans date d'agenda. */
export const listDestinations = (expenses) => [
  ...new Set(expenses.map(({ to }) => to?.n).filter(Boolean)),
];
