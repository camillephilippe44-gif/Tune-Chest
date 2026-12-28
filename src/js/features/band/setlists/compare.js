/** Ce qui change entre deux versions d'une setlist. Calcul pur (tests/unit/band-setlists.test.mjs). */
import { last } from "../../../shared/lists.js";
import { isSameData } from "../../../shared/merge.js";

export const SAME = "same";
export const ADDED = "added";
export const REMOVED = "removed";
export const MOVED = "moved";
export const CHANGED = "changed";

const FIELDS = ["name", "date", "lieu", "nt", "pr", "prs"];

/** Champs changés : `[{ field, before, after }]`. */
export const compareFields = (before, after) =>
  FIELDS.filter((field) => (before[field] ?? "") !== (after[field] ?? "")).map((field) => ({
    field,
    before: before[field] ?? "",
    after: after[field] ?? "",
  }));

/** Titres dans le nouvel ordre, les titres retirés à leur ancienne place : `[{ item, status }]`. */
export function compareItems(before, after) {
  const old = new Map(before.map((item) => [item.uid, item]));
  const kept = new Set(after.map(({ uid }) => uid));
  const steady = findSteady(before, after);
  const lines = after.map((item) => ({ item, status: getStatus(item, old, steady) }));

  let previous = null;
  for (const item of before) {
    if (!kept.has(item.uid)) {
      const index = lines.findIndex((line) => line.item.uid === previous);
      lines.splice(index + 1, 0, { item, status: REMOVED });
    }
    previous = item.uid;
  }
  return lines;
}

function getStatus(item, old, steady) {
  const known = old.get(item.uid);
  if (!known) return ADDED;
  if (!steady.has(item.uid)) return MOVED;
  return isSameData(known, item) ? SAME : CHANGED;
}

/** Le plus grand nombre de titres restés dans le même ordre : les autres ont été déplacés. */
function findSteady(before, after) {
  const positions = new Map(before.map(({ uid }, index) => [uid, index]));
  const common = after.filter(({ uid }) => positions.has(uid));
  const chains = [];
  for (const { uid } of common) {
    let best = [];
    for (const chain of chains) {
      const isAfter = positions.get(last(chain)) < positions.get(uid);
      if (isAfter && chain.length > best.length) best = chain;
    }
    chains.push([...best, uid]);
  }
  return new Set(chains.reduce((best, chain) => (chain.length > best.length ? chain : best), []));
}

export const hasChanges = (before, after) =>
  compareFields(before, after).length > 0 ||
  compareItems(before.items, after.items).some(({ status }) => status !== SAME);
