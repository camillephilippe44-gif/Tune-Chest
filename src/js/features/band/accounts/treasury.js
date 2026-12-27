/**
 * Ventes, stocks, compta et réserves. Calcul pur, testé par tests/unit/band-accounts.test.mjs.
 *
 * `band.prd` : articles `{ id, n: nom, t: cd | ts | nu | pk | o, p: prix }` ;
 *   un pack (`pk`) a aussi `cd` et `ts` : combien il contient de CD et de t-shirts.
 * `band.stk` : entrées et sorties de stock, hors ventes `{ id, p: article, q: quantité, d, n }`.
 * `band.vnt` : ventes `{ id, n, d, ev, q: { article: vendus et donnés }, m: { moyen: centimes },
 *   to: { moyen: réserve } }`.
 * `band.cpt` : compta `{ id, k: in | out | mv, d, n, c, w: qui, ok: réglé, res, res2, ev }`.
 * `band.res` : réserves `{ id, n, k: l | q | c, w: chez qui, c: somme comptée, nb: chèques, at }`.
 */
import { addUp } from "./money.js";
import { listActive } from "./records.js";
import { sumDue } from "./expenses.js";

export const PAYMENTS = [
  ["l", "Espèces"],
  ["q", "Chèques"],
  ["c", "Carte"],
  ["p", "En ligne"],
];
export const PRODUCT_TYPES = [
  ["cd", "💿 CD"],
  ["ts", "👕 T-shirt"],
  ["nu", "🎧 Numérique"],
  ["pk", "🎁 Pack"],
  ["o", "📦 Autre"],
];
/** Une vente numérique ou un pack ne vide aucun stock : les articles du pack se comptent à part. */
export const hasStock = ({ t: type }) => type !== "nu" && type !== "pk";
export const isPack = ({ t: type }) => type === "pk";

export const INCOME = "in";
export const EXPENSE = "out";
export const TRANSFER = "mv";

export const sumSale = ({ m: amounts = {} }) => addUp(Object.values(amounts));
/** Articles partis ; un pack n'en est pas un, ses articles sont déjà comptés. */
export function countItems({ q: quantities = {} }, products = []) {
  const packs = products.filter(isPack).map(({ id }) => id);
  return addUp(Object.keys(quantities).map((id) => (packs.includes(id) ? 0 : quantities[id])));
}

/** Ce que vaudraient les articles partis, au prix de vente : les dons font la différence. */
export function computeListPrice(products, quantities) {
  const getPrice = (type) =>
    Math.max(0, ...products.filter(({ t }) => t === type).map(({ p: price = 0 }) => price));
  // Ses articles sont comptés à l'unité : un pack n'ajoute que sa remise.
  const getDiscount = ({ p: price = 0, cd = 0, ts = 0 }) =>
    price - cd * getPrice("cd") - ts * getPrice("ts");
  const getValue = (product) => (isPack(product) ? getDiscount(product) : product.p || 0);
  return addUp(products.map((product) => getValue(product) * (quantities[product.id] || 0)));
}

export const countSold = (band, productId) =>
  addUp(listActive(band.vnt).map(({ q: quantities }) => quantities?.[productId]));

export function countStock(band, productId) {
  const moves = listActive(band.stk).filter(({ p }) => p === productId);
  return addUp(moves.map(({ q }) => q)) - countSold(band, productId);
}

/** Tout ce qui entre et sort d'une réserve : `[{ at, c }]`. */
function listMoves(band, reserveId) {
  const moves = [];
  for (const { at, m: amounts = {}, to = {} } of listActive(band.vnt)) {
    for (const [payment, amount] of Object.entries(amounts)) {
      if (to[payment] === reserveId) moves.push({ at, c: amount });
    }
  }
  for (const { at, k: kind, c: amount, ok: isSettled, res, res2 } of listActive(band.cpt)) {
    if (!isSettled) continue;
    if (res === reserveId) moves.push({ at, c: kind === INCOME ? amount : -amount });
    if (kind === TRANSFER && res2 === reserveId) moves.push({ at, c: amount });
  }
  for (const { at, res, t: shares } of listActive(band.frd)) {
    if (res === reserveId) moves.push({ at, c: -sumDue(shares) });
  }
  return moves;
}

/** Dernière somme comptée, plus ce qui est entré et sorti depuis. */
export const computeBalance = (band, { id, c: counted = 0, at: countedAt = "" }) =>
  counted +
  addUp(
    listMoves(band, id)
      .filter(({ at = "" }) => at > countedAt)
      .map(({ c }) => c),
  );

export const sumReserves = (band) =>
  addUp(listActive(band.res).map((reserve) => computeBalance(band, reserve)));

/** Bilan d'une date de l'agenda. */
export function summarizeEvent(band, eventId) {
  const ofEvent = (records) => listActive(records).filter(({ ev }) => ev === eventId);
  const entries = ofEvent(band.cpt);
  const sumKind = (kind) => addUp(entries.filter(({ k }) => k === kind).map(({ c }) => c));
  const income = sumKind(INCOME);
  const sales = addUp(ofEvent(band.vnt).map(sumSale));
  const spent = sumKind(EXPENSE);
  const expenses = addUp(ofEvent(band.fr).map(({ c }) => c));
  const count = entries.length + ofEvent(band.vnt).length + ofEvent(band.fr).length;
  return { income, sales, spent, expenses, count, rest: income + sales - spent - expenses };
}
