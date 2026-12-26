/** Collections des membres, quand ils les rendent visibles. */
import { getMyId, getSets, getTunes, requestServer } from "../../../bridges/common.js";
import { loadMembers } from "../members.js";

const KEPT_DURATION_MS = 3 * 60 * 1000;
/** Collections déjà reçues : `{ identifiant du groupe: { at, catalogs } }`. */
const received = {};

/** Ma collection, sans les morceaux à apprendre. */
export const getOwnCatalog = () => ({
  tunes: getTunes().filter(({ learn: isToLearn }) => !isToLearn),
  sets: getSets().filter(({ draft }) => !draft),
});

/** Rend `[{ userId, pseudo, catalog }]` ; `catalog` vaut `null` si elle n'est pas visible. */
export async function loadCatalogs(band) {
  const bandId = band.sh?.id;
  if (!bandId) return [];
  const known = received[bandId];
  if (known && Date.now() - known.at < KEPT_DURATION_MS) return known.catalogs;

  const members = (await loadMembers(band)).filter(
    ({ user_id: userId, status }) => userId && userId !== getMyId() && status !== "invited",
  );
  const published = members.length ? await fetchPublished(members) : [];
  const catalogs = members.map(({ user_id: userId, pseudo }) => {
    const found = published.find((catalog) => catalog.user_id === userId);
    return { userId, pseudo: pseudo || found?.pseudo || "?", catalog: found?.data || null };
  });
  received[bandId] = { at: Date.now(), catalogs };
  return catalogs;
}

async function fetchPublished(members) {
  const ids = members.map(({ user_id: userId }) => userId).join(",");
  const path = `/rest/v1/public_catalogs?select=user_id,pseudo,data&user_id=in.(${ids})`;
  return (await requestServer(path)) || [];
}
