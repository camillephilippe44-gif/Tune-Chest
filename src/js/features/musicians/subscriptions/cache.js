/**
 * Catalogues des musiciens suivis, gardés sur l'appareil : leurs suites s'ouvrent tout de suite,
 * même sans réseau.
 */
import { getMyId } from "../../../bridges/common.js";
import { openStore } from "../../../services/open-store.js";
import { fetchCatalogue, fetchCatalogueDate } from "../store.js";

const run = openStore("tunechest-abonnements", "catalogues");
/** Deux comptes du même appareil ne partagent rien. */
const getKey = (userId) => `${getMyId()} ${userId}`;

/** Rend `{ catalogue, updatedAt }`, ou rien. */
export async function readKept(userId) {
  try {
    return await run("readonly", (store) => store.get(getKey(userId)));
  } catch (error) {
    console.warn("Abonnements", error);
    return undefined;
  }
}

/** Dernière version du serveur ; rend `kept` si elle n'a pas changé, `null` si elle n'est plus visible. */
export async function fetchLatest(userId, kept) {
  if (kept && (await fetchCatalogueDate(userId)) === kept.updatedAt) return kept;
  const latest = await fetchCatalogue(userId);
  if (!latest.updatedAt) {
    await forgetCatalogue(userId);
    return null;
  }
  await change((store) => store.put({ id: getKey(userId), ...latest }));
  return latest;
}

export const forgetCatalogue = (userId) => change((store) => store.delete(getKey(userId)));
export const forgetSubscribedCatalogues = () => change((store) => store.clear());

/** Sans place sur l'appareil, les suites se lisent quand même en ligne. */
async function change(createRequest) {
  try {
    await run("readwrite", createRequest);
  } catch (error) {
    console.warn("Abonnements", error);
  }
}
