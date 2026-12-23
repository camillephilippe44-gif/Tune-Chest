/** Versions d'un morceau : la préférée, et les autres dans `alts`. */
import { createRandomId } from "../ids.js";
import { normalizeAbc } from "./abc-text.js";

/**
 * Ajoute la partition de `other` à `tune`, à côté de la sienne, ou à sa place s'il n'en a pas.
 * `from` : le musicien dont elle vient. Rend `false` si le morceau l'a déjà.
 */
export function addVersion(tune, other, from) {
  if (!other.abc) return false;
  if (!tune.abc) {
    tune.abc = other.abc;
    tune.key = other.key || tune.key;
    tune.parts = other.parts || tune.parts;
    tune.bars = other.bars || tune.bars;
    return true;
  }
  const notes = normalizeAbc(other.abc);
  const versions = tune.alts || [];
  if ([tune, ...versions].some(({ abc }) => normalizeAbc(abc) === notes)) return false;
  tune.alts = [...versions, createVersion(other, from, notes)];
  return true;
}

function createVersion({ abc, key, parts, bars }, from, notes) {
  const version = {
    id: createRandomId("v"),
    abc,
    key: key || "",
    parts: parts || 0,
    bars: bars || 0,
    lbl: from ? `Version de ${from}` : "Version importée",
    at: Date.now(),
  };
  // `fa` : ses notes au départ, pour voir plus tard si ce musicien a changé sa version.
  return from ? { ...version, from, fa: notes } : version;
}
