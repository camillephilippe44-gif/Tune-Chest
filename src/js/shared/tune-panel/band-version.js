/**
 * Version d'un morceau jouée par le groupe : `tune.old` garde celle d'avant le dernier changement.
 * Calcul pur, testé par tests/unit/band-version.test.mjs.
 */
import { copyData } from "../lists.js";
import { getNotes } from "../music/abc-notes.js";

const VERSION = ["abc", "key", "pk", "rhythm", "parts", "bars"];

const takeVersion = (tune) =>
  Object.fromEntries(
    VERSION.filter((name) => tune[name] !== undefined).map((name) => [name, copyData(tune[name])]),
  );

export const isSameVersion = (tune, other) => getNotes(tune.abc) === getNotes(other.abc);

/** À appeler avant de changer la partition du groupe. */
export function keepOldVersion(tune) {
  if (tune.abc) tune.old = takeVersion(tune);
}

function setVersion(tune, version) {
  for (const name of VERSION) delete tune[name];
  Object.assign(tune, version);
}

/** Le groupe joue la partition de `source` ; titre, compositeur et grille ne changent pas. */
export function useVersionOf(tune, source) {
  keepOldVersion(tune);
  setVersion(tune, takeVersion(source));
}

/** Reprend la version d'avant ; celle d'aujourd'hui prend sa place. */
export function restoreOldVersion(tune) {
  const { old } = tune;
  if (!old) return;
  keepOldVersion(tune);
  setVersion(tune, old);
}
