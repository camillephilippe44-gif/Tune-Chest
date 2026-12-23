/** Pont vers l'ancien code : boîte de réception, conversation ouverte, membres des groupes. */
/* global MSG, INBOX, BDS, CRS, BDM, bdMem, avLoad, NMS, openInbox, inboxBanner, pickMusician,
   importCatalogue, mountFriendRequests, vWho */

/** Conversation ouverte : `{ id, p: pseudo }`, ou `null` pour la liste. */
export const getConversation = () => MSG.conv;
export function setConversation(conversation) {
  MSG.conv = conversation;
}

/** Charge les photos et les noms des musiciens qui manquent encore. */
export const loadProfiles = (userIds) => avLoad(userIds);
export const isNameLoaded = (userId) => userId in NMS;
/** « Prénom (pseudo) », pour dire de qui vient un partage. */
export const describeMusician = (userId, pseudo) => vWho(userId, pseudo);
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
export const mountReceivedShares = (container) => openInbox(container);
export const showFriendRequests = (container) => mountFriendRequests(container);
export const importReceivedCatalogue = (payload) => importCatalogue(payload);
/** Retire des messages lus de la pastille 💬, sans attendre le serveur. */
export function removeFromUnreadCount(count) {
  INBOX.n = Math.max(0, INBOX.n - count);
  MSG.un = Math.max(0, MSG.un - count);
  inboxBanner();
}
