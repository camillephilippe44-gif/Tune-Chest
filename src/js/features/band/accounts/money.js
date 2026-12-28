/** Sommes d'argent : toujours en centimes entiers, pour que les additions tombent juste. */
import { getLocale } from "../../../bridges/common.js";

let currency = "EUR";
/** Devise du groupe affiché. */
export function setCurrency(code) {
  currency = code;
}

/** « 1 234,50 € » → 123450 ; `null` si ce n'est pas une somme. */
export function parseAmount(text) {
  const clean = String(text ?? "")
    .replace(/[\s\u00a0\u202f]|\p{Sc}/gu, "")
    .replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export const formatAmount = (cents) =>
  new Intl.NumberFormat(getLocale(), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(cents / 100);

/** Somme dans une case étroite : « 1 234,50 » ou « 35 », sans la devise. */
export function formatShortAmount(cents) {
  const digits = cents % 100 ? 2 : 0;
  return new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
}

/** Tarif au kilomètre : « 0,20 €/km », « 0,529 €/km ». */
export function formatRate(cents) {
  const options = {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 3,
  };
  return `${new Intl.NumberFormat(getLocale(), options).format(cents / 100)}/km`;
}

export const getCurrencySymbol = () =>
  new Intl.NumberFormat(getLocale(), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find(({ type }) => type === "currency").value;

/** Somme à écrire dans un champ : « 12,5 » ; vide pour une somme inconnue. */
export const toField = (cents) => (cents == null ? "" : String(cents / 100).replace(".", ","));

export const addUp = (amounts) => amounts.reduce((sum, amount) => sum + (amount || 0), 0);
