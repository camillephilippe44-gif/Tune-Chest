/**
 * Remise à zéro des comptes : chaque ligne est retirée, jamais effacée, avec `x.z` (1) en plus.
 * Articles, tarifs et musiciens restent. Calcul pur, testé par tests/unit/band-accounts.test.mjs.
 */
import { isActive, removeRecord, restoreRecord } from "./records.js";
import { HAS_TREASURY } from "./shown-parts.js";

const EXPENSE_LISTS = ["fr", "frd"];
const LISTS = [...EXPENSE_LISTS, "vnt", "stk", "cpt", "res"];
const listAll = (band, lists = LISTS) => lists.flatMap((name) => band[name] || []);
/** Ce qui est masqué n'est pas retiré à l'insu du groupe. */
const listShown = (band, hasTreasury) => listAll(band, hasTreasury ? LISTS : EXPENSE_LISTS);

export const isReset = ({ x: removal }) => Boolean(removal?.z);
export const countAccounts = (band, hasTreasury = HAS_TREASURY) =>
  listShown(band, hasTreasury).filter(isActive).length;

export function resetAccounts(band, hasTreasury = HAS_TREASURY) {
  const at = new Date().toISOString();
  for (const record of listShown(band, hasTreasury).filter(isActive)) {
    removeRecord(record);
    Object.assign(record.x, { at, z: 1 });
  }
}

/** Remises à zéro, la plus récente d'abord : `[{ at, by, records }]`. */
export function listResets(band) {
  const resets = new Map();
  for (const record of listAll(band).filter(isReset)) {
    const { at, by } = record.x;
    if (!resets.has(at)) resets.set(at, { at, by, records: [] });
    resets.get(at).records.push(record);
  }
  return [...resets.values()].sort((a, b) => b.at.localeCompare(a.at));
}

export const cancelReset = ({ records }) => records.forEach(restoreRecord);
