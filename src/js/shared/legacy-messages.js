/** Pont vers l'ancien code : boîte de réception, conversation ouverte, membres des groupes. */
/* global BDS, CRS, BDM, bdMem, pickMusician, importCatalogue,
   mountFriendRequests, impAny, Invitations */
import { getFullName } from "./legacy.js";

let conversation = null;
/** Conversation ouverte : `{ id, p: pseudo }`, ou `null` pour la liste. */
export const getConversation = () => conversation;
export function setConversation(opened) {
  conversation = opened;
}

export { isNameLoaded, loadMembers as loadProfiles } from "../services/members.js";
/** « Prénom (pseudo) », pour dire de qui vient un partage. */
export const describeMusician = (userId, pseudo) => getFullName(userId) || pseudo || "?";
/** Fenêtre de choix d'un ami ; `onChoice({ user_id, pseudo })`. */
export const chooseFriend = (title, onChoice) => pickMusician(title, onChoice, null, true);

/** Musiciens des groupes (ou des cours) partagés de l'espace affiché. */
export async function loadSpaceMembers(space) {
  const documents = (space === "e" ? CRS() : BDS()).filter(({ sh: sharing }) => sharing);
  await Promise.all(documents.map((shared) => bdMem(shared).catch(() => [])));
  const members = documents.flatMap(({ sh: sharing }) => BDM[sharing.id] || []);
  return new Set(members.map(({ user_id: userId }) => userId));
}

// Boîte de réception
/** Un lien ou un code ReelMate, collé depuis un message. */
export const importText = (text) => impAny(text);
export const showFriendRequests = (container) => mountFriendRequests(container);
export const importReceivedCatalogue = (payload) => importCatalogue(payload);

// Invitations à travailler à plusieurs (js/features/shared-documents/)
/** `[{ doc_id, invited_by, shared_docs: { title, kind } }]` ; vide sans connexion. */
export const listInvitations = () => Invitations.list();
/** « cette setlist », « ce groupe »… */
export const describeInvitation = (invitation) => Invitations.describeKind(invitation);
/** `onDone` est appelée si l'invitation a été acceptée. */
export const joinSharing = (invitation, onDone) => Invitations.join(invitation, onDone);
export const refuseInvitation = (invitation) => Invitations.refuse(invitation);
