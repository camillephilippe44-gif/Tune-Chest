/** Musiciens et catalogues publics : lecture sur le serveur, invitations. */
import { requestServer } from "../../bridges/common.js";

const CATALOGUES = "/rest/v1/public_catalogs";
const MEMBERS = "/rest/v1/members";
const GUESTS = "/rest/v1/doc_members";
const MAX_MEMBERS = 2000;

/** Tous les musiciens qui ont un pseudo, avec la taille de leur catalogue s'il est visible. */
export async function fetchMusicians() {
  const members = `${MEMBERS}?select=user_id,pseudo&pseudo=not.is.null&order=pseudo`;
  const [catalogues, everyone] = await Promise.all([
    requestServer(
      `${CATALOGUES}?select=user_id,pseudo,nt,ns,updated_at,corrected:data->cor&order=pseudo`,
    ),
    requestServer(`${members}&limit=${MAX_MEMBERS}`).catch(() => []),
  ]);
  const musicians = new Map((catalogues || []).map((owner) => [owner.user_id, owner]));
  for (const { user_id, pseudo } of everyone || []) {
    if (!musicians.has(user_id)) musicians.set(user_id, { user_id, pseudo, nt: null, ns: null });
  }
  return [...musicians.values()];
}

/** `{ catalogue, updatedAt }` ; vide si le musicien vient de masquer son catalogue. */
export async function fetchCatalogue(userId) {
  const query = `select=data,updated_at&user_id=eq.${userId}`;
  const [row] = (await requestServer(`${CATALOGUES}?${query}`)) || [];
  return { catalogue: row?.data || { tunes: [], sets: [] }, updatedAt: row?.updated_at };
}
/** Date de sa dernière publication : bien plus léger que le catalogue. */
export async function fetchCatalogueDate(userId) {
  const query = `select=updated_at&user_id=eq.${userId}`;
  const [row] = (await requestServer(`${CATALOGUES}?${query}`)) || [];
  return row?.updated_at;
}

/** Invite un musicien dans un groupe ou une fiche déjà partagés. */
export const inviteTo = (documentId, userId) =>
  requestServer(GUESTS, {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ doc_id: documentId, user_id: userId }),
  });
