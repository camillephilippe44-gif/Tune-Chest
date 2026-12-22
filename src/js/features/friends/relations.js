/** Relations d'amitié, d'après les demandes du serveur. Logique pure. */

export const FRIEND = "f";
export const REQUEST_SENT = "out";
export const REQUEST_RECEIVED = "in";
/** J'ai refusé sa demande : je peux encore l'accepter. Un refus de l'autre reste « envoyée ». */
export const REFUSED_BY_ME = "ref";

/** Rend `{ numéro du musicien: { status, pseudo, date } }`. `pseudo` : seulement s'il a demandé. */
export function buildRelations(requests, myId) {
  const relations = {};
  for (const request of requests) {
    const isMine = request.from_user === myId;
    if (!isMine && request.to_user !== myId) continue;
    const otherId = isMine ? request.to_user : request.from_user;
    // Deux demandes croisées : l'amitié l'emporte.
    if (relations[otherId]?.status === FRIEND) continue;
    relations[otherId] = {
      status: readStatus(request.status, isMine),
      pseudo: isMine ? "" : request.from_pseudo,
      date: request.created_at,
    };
  }
  return relations;
}

function readStatus(serverStatus, isMine) {
  if (serverStatus === "accepted") return FRIEND;
  if (isMine) return REQUEST_SENT;
  return serverStatus === "pending" ? REQUEST_RECEIVED : REFUSED_BY_ME;
}
