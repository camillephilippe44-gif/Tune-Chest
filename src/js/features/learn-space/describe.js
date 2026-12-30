/** Petites phrases de l'écran Apprendre. Calcul pur, testé par tests/unit/learn-space.test.mjs. */
const PLURALS = { morceau: "morceaux", chanson: "chansons" };

/** « 1 morceau », « 3 morceaux » ; vide s'il n'y en a pas. */
export function describeCount(count, name) {
  if (!count) return "";
  return `${count} ${count > 1 ? PLURALS[name] : name}`;
}

export function describeToday({ dueCount, doneCount }) {
  if (dueCount) return `${describeCount(dueCount, "morceau")} à réviser`;
  return doneCount ? "✔ terminée" : "Quelques morceaux à rejouer chaque jour";
}
