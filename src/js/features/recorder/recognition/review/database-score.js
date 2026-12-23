/** Partition d'un morceau trouvé par la reconnaissance : celle du catalogue, sinon celle de la base. */
import { loadMelodyPool } from "../../../../bridges/search.js";
import { findTune } from "../../../../bridges/common.js";

export async function findDatabaseEntry(key) {
  const pool = await loadMelodyPool();
  return pool.find(({ k }) => k === key);
}

export async function findDatabaseAbc(key) {
  const entry = await findDatabaseEntry(key);
  return (entry?.mine && findTune(entry.mine)?.abc) || entry?.abc;
}
