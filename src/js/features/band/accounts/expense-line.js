/** Ligne d'un frais dans une liste. */
import { TRIP } from "./expenses.js";
import { createLine, formatRecordDay } from "./parts.js";

export function createExpenseLine(expense, onOpen) {
  const { k: kind, w: who, c: amount, n: comment, km, fm: from, to, rt: isReturn } = expense;
  const isTrip = kind === TRIP;
  const arrow = isReturn ? "⇄" : "→";
  const route = [from?.n, to?.n].filter(Boolean).join(` ${arrow} `);
  return createLine({
    title: isTrip ? `🚗 ${route || comment || "Trajet"}` : `🧾 ${comment || "Autre frais"}`,
    details: [formatRecordDay(expense), who, isTrip && `${km} km`, isTrip && route && comment],
    amount,
    onOpen,
  });
}
