/** Boîte de réception, conversation ouverte, membres des groupes. */
import { app } from "./registry.js";
import { getFullName } from "./common.js";

/** Longueur acceptée par le serveur. */
const MAX_LENGTH = 2000;
let conversation = null;
/** Conversation ouverte : `{ id, p: pseudo, topic: morceau dont on parle }`, ou `null` pour la liste. */
export const getConversation = () => conversation;
export function setConversation(opened) {
  conversation = opened;
}

export { isNameLoaded, loadMembers as loadProfiles } from "../services/members.js";
/** « Prénom (pseudo) », pour dire de qui vient un partage. */
export const describeMusician = (userId, pseudo) => getFullName(userId) || pseudo || "?";
/** Fenêtre de choix d'un ami ; `onChoice({ user_id, pseudo })`. */
export const chooseFriend = (title, onChoice) => app.pickMusician(title, onChoice, null, true);

/** Fenêtre de choix d'un morceau : `{ title… }`, ou `null`. */
export const pickTune = () => app.recorder.pickTune();

/** Musiciens des groupes (ou des cours) partagés de l'espace affiché. */
export async function loadSpaceMembers(space) {
  const documents = (space === "e" ? app.listTeachingSheets() : app.listBands()).filter(
    ({ sh: sharing }) => sharing,
  );
  await Promise.all(documents.map((shared) => app.loadBandMembers(shared).catch(() => [])));
  const members = documents.flatMap(({ sh: sharing }) => app.knownBandMembers[sharing.id] || []);
  return new Set(members.map(({ user_id: userId }) => userId));
}

/**
 * Prévient un ami par un message, donc par une notification ; sinon, il verra dans l'appli. Rend vrai
 * si le message est parti.
 */
export const sendMessageToFriend = (userId, text) =>
  app
    .sendMessage(userId, text.slice(0, MAX_LENGTH))
    .then(() => true)
    .catch((error) => {
      console.warn("Message non envoyé", error);
      return false;
    });

// Boîte de réception
/** Un lien ou un code ReelMate, collé depuis un message. */
export const importText = (text) => app.importFromText(text);
export const showFriendRequests = (container) => app.mountFriendRequests(container);
export const importReceivedCatalogue = (payload) => app.importCatalogue(payload);

// Invitations à travailler à plusieurs (js/features/shared-documents/)
/** `[{ doc_id, invited_by, shared_docs: { title, kind } }]` ; vide sans connexion. */
export const listInvitations = () => app.invitations.list();
/** « cette setlist », « ce groupe »… */
export const describeInvitation = (invitation) => app.invitations.describeKind(invitation);
/** `onDone` est appelée si l'invitation a été acceptée. */
export const joinSharing = (invitation, onDone) => app.invitations.join(invitation, onDone);
export const refuseInvitation = (invitation) => app.invitations.refuse(invitation);

// Réponses aux retours (js/features/admin/)
/** `Map(numéro du retour → [{ isMine, text, date }])`. */
export const fetchFeedbackReplies = () => app.feedbackReplies.fetch();
/** Écrit à l'auteur du retour, dans ses messages. */
export const sendFeedbackReply = (feedback, text) => app.feedbackReplies.send(feedback, text);
