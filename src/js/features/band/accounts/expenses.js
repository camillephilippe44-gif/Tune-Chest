/**
 * Frais des musiciens et leur répartition. Calcul pur, testé par tests/unit/band-accounts.test.mjs.
 *
 * `band.fr` : `{ id, w: qui, d: jour, k: t (trajet) | o (autre) | r (reçu), c: centimes, n: commentaire, ev,
 * rp }` ; un trajet a aussi `fm` et `to` (`{ n: nom, c: [longitude, latitude] }`), `rt` (1 =
 * aller-retour), `km` (en tout) et `r` (centimes du kilomètre). `rp` : répartition qui l'a soldé.
 * `band.frd` : répartitions `{ id, d, at, by, t: [{ n: qui, c: total, due }], res: réserve }`.
 * `band.mus` : `{ id: nom, ins: instruments, dep: départ habituel, gc: agenda Google, off }` ;
 * `off` : 1 s'il ne compte pas dans la répartition ; `sub` : 1 pour un remplaçant, jamais compté.
 */
import { addUp } from "./money.js";
import { listActive, sortByDay } from "./records.js";

export const TRIP = "t";
export const OTHER = "o";
/** Argent reçu d'un organisateur : une somme négative, qui baisse le total du musicien. */
export const REFUND = "r";

/** `rate` : centimes du kilomètre, d'après les réglages du groupe (settings/settings.js). */
export const computeTripCost = (km, rate) => Math.round(km * rate);

/** Frais qui n'ont pas encore été répartis. */
export const listOpenExpenses = (band) => sortByDay(listActive(band.fr).filter(({ rp }) => !rp));
export const listExpensesOf = (band, splitId) =>
  sortByDay(listActive(band.fr).filter(({ rp }) => rp === splitId));

export const findMusician = (band, name) => band.mus?.find(({ id }) => id === name);

/** Titulaires : membres du groupe et musiciens ajoutés à la main, sans doublon ni remplaçant. */
export function listMusicians(band, pseudos) {
  const added = listActive(band.mus).map(({ id }) => id);
  return [...new Set([...pseudos, ...added])].filter((name) => !findMusician(band, name)?.sub);
}

/**
 * Total de chacun, et ce qu'il doit recevoir : le total le plus bas est retiré à tout le monde.
 * Un musicien écarté de la répartition compte seulement s'il a des frais.
 */
export function computeShares(band, names) {
  const expenses = listOpenExpenses(band);
  const totalOf = (name) => addUp(expenses.filter(({ w }) => w === name).map(({ c }) => c));
  const everyone = [...new Set([...names, ...expenses.map(({ w }) => w)])];
  const shares = everyone
    .filter((name) => !findMusician(band, name)?.off || expenses.some(({ w }) => w === name))
    .map((name) => ({ n: name, c: totalOf(name) }));
  const lowest = shares.length ? Math.min(...shares.map(({ c }) => c)) : 0;
  return shares.map((share) => ({ ...share, due: share.c - lowest }));
}

export const sumDue = (shares) => addUp(shares.map(({ due }) => due));

/** Marque les frais ouverts comme répartis : les compteurs repartent de zéro. */
export function applySplit(band, split) {
  for (const expense of listOpenExpenses(band)) expense.rp = split.id;
  band.frd.push(split);
}

/** Annule une répartition : ses frais redeviennent à répartir. */
export function cancelSplit(band, split) {
  for (const expense of band.fr) if (expense.rp === split.id) delete expense.rp;
}

/** Derniers lieux utilisés, le plus récent d'abord. */
export function listRecentPlaces(band, count = 5) {
  const places = new Map();
  for (const { fm: from, to } of sortByDay(listActive(band.fr))) {
    for (const place of [to, from]) {
      if (place?.c && !places.has(place.n)) places.set(place.n, place);
    }
  }
  return [...places.values()].slice(0, count);
}
