/** Petite phrase de la séance du jour. Calcul pur, testé par tests/unit/learn-space.test.mjs. */
export function describeToday({ dueCount, doneCount }) {
  if (dueCount) return `${dueCount} morceau${dueCount > 1 ? "x" : ""} à réviser`;
  return doneCount ? "✔ terminée" : "Quelques morceaux à rejouer chaque jour";
}
