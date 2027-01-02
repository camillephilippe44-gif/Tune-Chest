/**
 * Programmes de céilí donnés avec un groupe. Son répertoire en garde la liste (`progs`, numéros de
 * partages, écrite par son créateur) : accepter l'invitation au groupe accepte aussi les leurs.
 */
import { getCeilidhPrograms, getMyId, saveData, toast } from "../../bridges/common.js";
import { listSeparateRepertoires } from "../../shared/ceilidh-groups.js";
import { CEILIDH, isRepertoireInvitation } from "./kinds.js";
import { acceptInvitation, fetchDocument, fetchLinkedPrograms } from "./server.js";

const isProgramInvitation = (invitation) =>
  invitation.shared_docs?.kind === CEILIDH && !isRepertoireInvitation(invitation);

/** Programmes liés aux groupes que j'ai déjà rejoints. */
function listJoinedLinks() {
  // Un répertoire tout juste reçu est encore parmi les programmes : les lire le range à sa place.
  getCeilidhPrograms();
  return listSeparateRepertoires()
    .filter(({ sh: sharing }) => sharing)
    .flatMap(({ progs = [] }) => progs);
}

/** Le serveur n'est interrogé que si un groupe et un programme attendent tous les deux. */
async function listWaitingLinks(invitations) {
  const repertoires = invitations.filter(isRepertoireInvitation);
  if (!repertoires.length || !invitations.some(isProgramInvitation)) return [];
  const links = await Promise.all(
    repertoires.map(({ doc_id: id }) => fetchLinkedPrograms(id).catch(() => [])),
  );
  return links.flat();
}

/**
 * Rejoint tout seul les programmes des groupes déjà rejoints, et cache ceux qui viendront avec un
 * groupe. Rend les invitations à montrer. `addProgram(document, id)` range le programme reçu.
 */
export async function settleInvitations(invitations, addProgram) {
  const joined = listJoinedLinks();
  const isJoinable = (one) => isProgramInvitation(one) && joined.includes(one.doc_id);
  const toJoin = invitations.filter(isJoinable);
  const names = [];
  for (const { doc_id: id } of toJoin) {
    const name = await joinOnce(id, addProgram).catch((error) => {
      console.warn("Invitation non acceptée", error);
      return "";
    });
    if (name) names.push(name);
  }
  if (names.length) {
    saveData();
    toast("💃 Programme du groupe ajouté", names.join(", "));
  }
  const others = invitations.filter((one) => !isJoinable(one));
  const waiting = await listWaitingLinks(others);
  return others.filter((one) => !isProgramInvitation(one) || !waiting.includes(one.doc_id));
}

/** La boîte de réception peut être relue deux fois en même temps. */
const inProgress = new Set();
const isKnown = (id) => getCeilidhPrograms().some(({ sh: sharing }) => sharing?.id === id);

async function joinOnce(id, addProgram) {
  if (inProgress.has(id)) return "";
  inProgress.add(id);
  try {
    const document = await fetchDocument(id);
    if (!document) return "";
    await acceptInvitation(id, getMyId());
    if (isKnown(id)) return "";
    return addProgram(document, id).name;
  } finally {
    inProgress.delete(id);
  }
}
