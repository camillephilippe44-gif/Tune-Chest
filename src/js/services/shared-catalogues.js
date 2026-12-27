/** Catalogues que les autres musiciens rendent visibles (table `public_catalogs`). */
import { getOpenAccount } from "./account.js";
import { forgetKeptCatalogues, keepCatalogues, readKeptCatalogues } from "./kept-catalogues.js";
import { loadMembers } from "./members.js";
import { requestServer } from "./server.js";

const TABLE = "/rest/v1/public_catalogs";
const CACHE_MS = 60 * 1000;
/** Au-delà, l'adresse de la demande serait trop longue. */
const MAX_IDS = 40;

let cached = null;

/** `[{ user_id, pseudo, data }]`, gardés une minute ; les noms des musiciens sont chargés aussi. */
export async function fetchSharedCatalogues() {
  const account = getOpenAccount();
  if (!account) {
    throw new Error(
      "Il faut un compte (⚙ → 👤 Compte) pour voir les versions des autres musiciens.",
    );
  }
  if (cached && Date.now() - cached.time < CACHE_MS) return cached.catalogues;
  const catalogues = await fetchChanged(account.uid);
  await loadMembers(catalogues.map(({ user_id: userId }) => userId));
  if (getOpenAccount()?.uid === account.uid) cached = { time: Date.now(), catalogues };
  return catalogues;
}

/** Demande d'abord les dates, bien plus légères que les catalogues. */
async function fetchChanged(myId) {
  const query = `select=user_id,pseudo,updated_at&user_id=neq.${myId}`;
  const owners = (await requestServer(`${TABLE}?${query}`)) || [];
  const kept = new Map((await readKeptCatalogues()).map((copy) => [copy.id, copy]));
  const changedIds = owners
    .filter(({ user_id: id, updated_at: date }) => kept.get(id)?.updatedAt !== date)
    .map(({ user_id: id }) => id);
  const changed = await fetchContents(changedIds);

  const visibleIds = new Set(owners.map(({ user_id: id }) => id));
  const goneIds = [...kept.keys()].filter((id) => !visibleIds.has(id));
  if (getOpenAccount()?.uid === myId) await keepCatalogues(changed, goneIds);
  for (const copy of changed) kept.set(copy.id, copy);
  return owners
    .filter(({ user_id: id }) => kept.has(id))
    .map(({ user_id: id, pseudo }) => ({ user_id: id, pseudo, data: kept.get(id).data }));
}

async function fetchContents(ids) {
  const contents = [];
  for (let start = 0; start < ids.length; start += MAX_IDS) {
    const list = ids.slice(start, start + MAX_IDS).join(",");
    const path = `${TABLE}?select=user_id,updated_at,data&user_id=in.(${list})`;
    contents.push(...((await requestServer(path)) || []));
  }
  return contents.map(({ user_id: id, updated_at: updatedAt, data }) => ({ id, updatedAt, data }));
}

export async function forgetSharedCatalogues() {
  cached = null;
  await forgetKeptCatalogues();
}
