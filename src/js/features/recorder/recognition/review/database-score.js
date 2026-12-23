/** Partition d'un morceau trouvé par la reconnaissance : celle du catalogue, sinon celle de la base. */
import { loadMelodyPool } from "../../../../shared/legacy-search.js";
import { findTune } from "../../../../shared/legacy.js";

export async function findDatabaseEntry(key) {
  const pool = await loadMelodyPool();
  return pool.find(({ k }) => k === key);
}

export async function findDatabaseAbc(key) {
  const entry = await findDatabaseEntry(key);
  return (entry?.mine && findTune(entry.mine)?.abc) || entry?.abc;
}
