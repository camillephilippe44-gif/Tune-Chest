/** Sommes d'argent : toujours en centimes entiers, pour que les additions tombent juste. */
import { getLocale } from "../../../bridges/common.js";

/** « 1 234,50 € » → 123450 ; `null` si ce n'est pas une somme. */
export function parseAmount(text) {
  const clean = String(text ?? "")
    .replace(/[\s\u00a0\u202f€]/g, "")
    .replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export const formatAmount = (cents) =>
  new Intl.NumberFormat(getLocale(), { style: "currency", currency: "EUR" }).format(cents / 100);

/** Somme à écrire dans un champ : « 12,5 » ; vide pour une somme inconnue. */
export const toField = (cents) => (cents == null ? "" : String(cents / 100).replace(".", ","));

export const addUp = (amounts) => amounts.reduce((sum, amount) => sum + (amount || 0), 0);
