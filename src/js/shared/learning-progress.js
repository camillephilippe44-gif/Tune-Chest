/**
 * Où on en est d'un morceau « à apprendre » : de 0 (pas commencé) à 3 (presque su).
 * `tune.wip` (commencé ou non) existait avant ; `tune.av` y ajoute le degré.
 */
export const PROGRESS = [
  { step: 0, symbol: "⏳", name: "Pas commencé" },
  { step: 1, symbol: "🌱", name: "À peine" },
  { step: 2, symbol: "🌿", name: "Pas trop mal" },
  { step: 3, symbol: "🌳", name: "Presque su" },
];

/** Un morceau « en cours » d'avant ces degrés en est au premier. */
export const getProgress = ({ wip: isStarted, av: step }) => (isStarted ? step || 1 : 0);

export function describeProgress(tune) {
  const { symbol, name } = PROGRESS[getProgress(tune)];
  return `${symbol} ${name}`;
}

export function setProgress(tune, step) {
  tune.wip = step > 0;
  if (step) tune.av = step;
  else delete tune.av;
}

/** Appris : le morceau passe dans Mes morceaux, avec son niveau (0 : non précisé). */
export function markLearned(tune, level) {
  setProgress(tune, 0);
  Object.assign(tune, { learn: false, lvl: level });
}
