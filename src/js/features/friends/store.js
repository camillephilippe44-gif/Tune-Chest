/** Amis : lecture et changements sur le serveur. */
import {
  checkInbox,
  confirmAction,
  describeError,
  getMyId,
  isAdministrator,
  isSignedIn,
  notify,
  requestServer,
  toast,
} from "../../bridges/common.js";
import { buildRelations, FRIEND, REQUEST_RECEIVED } from "./relations.js";

const TABLE = "/rest/v1/friend_requests";
const COLUMNS = "from_user,to_user,status,from_pseudo,created_at";
const FRESH_MS = 15 * 1000;

/** `ok` : liste lue avec succès (faux si le serveur ne répond pas). */
export const friendships = { ok: false, relations: {}, loadedAt: 0 };

let notifyLoaded = () => {};
export function onFriendsLoaded(listener) {
  notifyLoaded = listener;
}

export async function loadFriends(force = false) {
  if (!isSignedIn()) return friendships;
  if (!force && friendships.ok && Date.now() - friendships.loadedAt < FRESH_MS) return friendships;
  try {
    const requests = (await requestServer(`${TABLE}?select=${COLUMNS}`)) || [];
    friendships.relations = buildRelations(requests, getMyId());
    friendships.loadedAt = Date.now();
    friendships.ok = true;
  } catch (error) {
    friendships.ok = false;
    console.warn("Amis non chargés", error);
  }
  notifyLoaded();
  return friendships;
}

/** Mes amis, avec leurs noms : `[{ user_id, pseudo, prenom, nom }]` ; échoue sans connexion. */
export async function listFriends() {
  const { relations } = await loadFriends();
  const ids = Object.keys(relations).filter((id) => relations[id].status === FRIEND);
  if (!ids.length) return [];
  const path = "/rest/v1/members?select=user_id,pseudo,prenom,nom";
  const friends = (await requestServer(`${path}&user_id=in.(${ids.join(",")})`)) || [];
  return friends.filter(({ pseudo }) => pseudo).sort((a, b) => a.pseudo.localeCompare(b.pseudo));
}

/** Sans liste (serveur muet), on fait comme si tout le monde était ami : le serveur, lui, protège. */
export function getStatus(userId) {
  if (!friendships.ok) return FRIEND;
  return friendships.relations[userId]?.status || "";
}

export const canSeeCatalogue = (userId) =>
  isAdministrator() || userId === getMyId() || getStatus(userId) === FRIEND;

export function getReceivedRequests() {
  if (!friendships.ok) return [];
  return Object.entries(friendships.relations)
    .filter(([, relation]) => relation.status === REQUEST_RECEIVED)
    .map(([userId, { pseudo, date }]) => ({ user_id: userId, pseudo, at: date }));
}

const ACTIONS = {
  add: requestFriend,
  acc: acceptRequest,
  ref: refuseRequest,
  cancel: cancelRequest,
  del: removeFriend,
};

/** Rend `true` si l'action est faite ; `false` si elle est annulée ou refusée par le serveur. */
export async function actOnFriend(userId, action, pseudo) {
  if (!getMyId()) return false;
  try {
    if ((await ACTIONS[action](userId, pseudo)) === false) return false;
  } catch (error) {
    notify(describeError(error));
    return false;
  }
  await loadFriends(true);
  checkInbox();
  return true;
}

async function requestFriend(userId, pseudo) {
  await write(TABLE, "POST", { to_user: userId });
  toast("🤝 Demande envoyée", `${pseudo || ""} doit l’accepter`);
}

async function acceptRequest(userId, pseudo) {
  await answerRequest(userId, "accepted");
  toast("🤝 Vous êtes amis", pseudo || "");
}

function refuseRequest(userId) {
  return answerRequest(userId, "refused");
}

function answerRequest(userId, status) {
  const request = `from_user=eq.${userId}&to_user=eq.${getMyId()}`;
  return write(`${TABLE}?${request}`, "PATCH", { status });
}

async function cancelRequest(userId, pseudo) {
  const question = `Annuler ta demande d’ami à ${pseudo || "ce musicien"} ?`;
  return (await confirmAction(question)) ? deleteRelation(userId) : false;
}

async function removeFriend(userId, pseudo) {
  const consequence = "Vous ne pourrez plus vous écrire ni voir vos morceaux.";
  const question = `Retirer ${pseudo || "ce musicien"} de tes amis ? ${consequence}`;
  return (await confirmAction(question)) ? deleteRelation(userId) : false;
}

/** Efface la relation dans les deux sens. */
async function deleteRelation(userId) {
  const me = getMyId();
  const sent = `and(from_user.eq.${me},to_user.eq.${userId})`;
  const received = `and(from_user.eq.${userId},to_user.eq.${me})`;
  await write(`${TABLE}?or=(${sent},${received})`, "DELETE");
}

const write = (path, method, body) =>
  requestServer(path, {
    method,
    headers: { Prefer: "return=minimal" },
    body: body && JSON.stringify(body),
  });
