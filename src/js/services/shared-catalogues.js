/** Catalogues que les autres musiciens rendent visibles (table `public_catalogs`). */
import { getOpenAccount } from "./account.js";
import { loadMembers } from "./members.js";
import { requestServer } from "./server.js";

const TABLE = "/rest/v1/public_catalogs";
const CACHE_MS = 3 * 60 * 1000;

let cached = null;

/** `[{ user_id, pseudo, data }]`, gardés trois minutes ; les noms des musiciens sont chargés aussi. */
export async function fetchSharedCatalogues() {
  const account = getOpenAccount();
  if (!account) {
    throw new Error(
      "Il faut un compte (⚙ → 👤 Compte) pour voir les versions des autres musiciens.",
    );
  }
  if (cached && Date.now() - cached.time < CACHE_MS) return cached.catalogues;
  const query = `select=user_id,pseudo,data&user_id=neq.${account.uid}`;
  const catalogues = (await requestServer(`${TABLE}?${query}`)) || [];
  await loadMembers(catalogues.map(({ user_id: userId }) => userId));
  cached = { time: Date.now(), catalogues };
  return catalogues;
}
