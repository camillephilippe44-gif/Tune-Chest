/** Ligne d'un frais dans une liste. */
import { getFirstName } from "../first-names.js";
import { REFUND, TRIP } from "./expenses.js";
import { createLine, formatRecordDay } from "./parts.js";

/** `link` : à quoi il se rattache, quand la liste ne le montre pas. */
export function createExpenseLine(expense, onOpen, link) {
  const { k: kind, w: who, c: amount, n: comment, km, fm: from, to, rt: isReturn } = expense;
  const isTrip = kind === TRIP;
  const arrow = isReturn ? "⇄" : "→";
  const route = [from?.n, to?.n].filter(Boolean).join(` ${arrow} `);
  return createLine({
    title: isTrip ? `🚗 ${route || comment || "Trajet"}` : describeAmount(kind, comment),
    details: [
      formatRecordDay(expense),
      getFirstName(who),
      isTrip && `${km} km`,
      isTrip && route && comment,
      link,
    ],
    amount,
    onOpen,
  });
}

const describeAmount = (kind, comment) =>
  kind === REFUND ? `💶 ${comment || "Argent reçu"}` : `🧾 ${comment || "Autre frais"}`;
