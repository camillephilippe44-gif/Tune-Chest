/** Versions d'un morceau : la préférée, et les autres dans `alts`. */
import { createRandomId } from "../ids.js";
import { normalizeAbc } from "./abc-text.js";

const OWN_VERSION = "Ma version";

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
    moveSource(other, tune);
    return true;
  }
  const notes = normalizeAbc(other.abc);
  const versions = tune.alts || [];
  if ([tune, ...versions].some(({ abc }) => normalizeAbc(abc) === notes)) return false;
  tune.alts = [...versions, createVersion(other, from, notes)];
  return true;
}

/**
 * La version numéro `index` devient la préférée ; celle qui l'était prend sa place.
 * Les numéros commencent à 1 : le 0 est la préférée.
 */
export function makeFavorite(tune, index) {
  const chosen = tune.alts?.[index - 1];
  if (!chosen) return;
  const replaced = {
    id: createRandomId("v"),
    abc: tune.abc,
    key: tune.key || "",
    parts: tune.parts || 0,
    bars: tune.bars || 0,
    lbl: tune.vlbl || OWN_VERSION,
    at: Date.now(),
  };
  moveSource(tune, replaced);
  moveSource(chosen, tune);
  tune.alts.splice(index - 1, 1, replaced);
  tune.abc = chosen.abc;
  tune.key = chosen.key || tune.key;
  tune.parts = chosen.parts || tune.parts;
  tune.bars = chosen.bars || tune.bars;
  if (chosen.lbl && chosen.lbl !== OWN_VERSION) tune.vlbl = chosen.lbl;
  else delete tune.vlbl;
}

/** Met `version` à la place de la préférée, qui reste dans les autres. `from` : voir addVersion. */
export function preferVersion(tune, version, from) {
  const notes = normalizeAbc(version.abc);
  if (normalizeAbc(tune.abc) === notes) return;
  addVersion(tune, version, from);
  const place = (tune.alts || []).findIndex(({ abc }) => normalizeAbc(abc) === notes);
  if (place >= 0) makeFavorite(tune, place + 1);
}

/** La source suit ses notes (js/shared/version-source/). */
function moveSource({ vs: source }, target) {
  if (source) target.vs = source;
  else delete target.vs;
}

function createVersion({ abc, key, parts, bars, vs }, from, notes) {
  const version = {
    id: createRandomId("v"),
    abc,
    key: key || "",
    parts: parts || 0,
    bars: bars || 0,
    lbl: from ? `Version de ${from}` : "Version importée",
    at: Date.now(),
    ...(vs && { vs }),
  };
  // `fa` : ses notes au départ, pour voir plus tard si ce musicien a changé sa version.
  return from ? { ...version, from, fa: notes } : version;
}
