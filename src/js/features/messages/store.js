/** Messages et blocages : lecture et changements sur le serveur. */
import { getMyId, requestServer } from "../../bridges/common.js";
import { FEEDBACK_START } from "./topics.js";

const MESSAGES = "/rest/v1/messages";
const EDIT_MESSAGE = "/rest/v1/rpc/tc_edit_message";
/** Réponse du serveur quand la fonction n'est pas installée. */
const UNKNOWN_FUNCTION = "PGRST202";
const SHARES = "/rest/v1/shares";
const BLOCKS = "/rest/v1/blocks";
const MEMBERS = "/rest/v1/members";
const LATEST_COUNT = 400;
const FEEDBACK_COUNT = 1000;
const THREAD_COUNT = 300;
const UNREAD_COUNT = 99;
const RECEIVED_COUNT = 50;
const MUSICIAN_COUNT = 1000;

const read = async (path) => (await requestServer(path)) || [];
const write = (path, method, body) =>
  requestServer(path, {
    method,
    headers: { Prefer: "return=minimal" },
    body: body && JSON.stringify(body),
  });

/** Derniers messages envoyés et reçus, du plus récent au plus ancien. */
export function fetchLatestMessages() {
  const me = getMyId();
  const columns = "from_user,to_user,from_pseudo,body,created_at,read_at";
  const mine = `or=(from_user.eq.${me},to_user.eq.${me})`;
  return read(`${MESSAGES}?select=${columns}&${mine}&order=created_at.desc&limit=${LATEST_COUNT}`);
}

/** Messages échangés avec un musicien, du plus ancien au plus récent. */
export function fetchMessagesWith(userId) {
  const order = `order=created_at.asc&limit=${THREAD_COUNT}`;
  return read(`${MESSAGES}?select=*&${betweenMeAnd(userId)}&${order}`);
}

/** Mes messages qui parlent d'un retour (topics.js), du plus ancien au plus récent. */
export function fetchFeedbackMessages() {
  const filter = `body=like.${encodeURIComponent(`${FEEDBACK_START}*`)}`;
  const order = `order=created_at.asc&limit=${FEEDBACK_COUNT}`;
  return read(`${MESSAGES}?select=from_user,body,created_at&${filter}&${order}`);
}

/** Morceaux et suites échangés avec un musicien, pas encore ajoutés ni ignorés. */
export function fetchSharesWith(userId) {
  const columns = "id,from_user,to_user,label,nt,ns,created_at";
  return read(`${SHARES}?select=${columns}&${betweenMeAnd(userId)}&order=created_at.asc`);
}

function betweenMeAnd(userId) {
  const me = getMyId();
  const sent = `and(from_user.eq.${me},to_user.eq.${userId})`;
  const received = `and(from_user.eq.${userId},to_user.eq.${me})`;
  return `or=(${sent},${received})`;
}

export const sendMessage = (userId, body) => write(MESSAGES, "POST", { to_user: userId, body });

export const deleteMessage = (id) => write(`${MESSAGES}?id=eq.${id}`, "DELETE");

/** Change le texte d'un message que j'ai envoyé (supabase/2026-12-27-messages.sql). */
export async function editMessage(id, body) {
  try {
    await write(EDIT_MESSAGE, "POST", { message_id: id, new_body: body });
  } catch (error) {
    if (error.code !== UNKNOWN_FUNCTION) throw error;
    throw new Error("Le serveur ne permet pas encore de modifier un message.");
  }
}

/** `smiley` : `null` pour retirer sa réaction. */
export const setReaction = (id, smiley) =>
  write(`${MESSAGES}?id=eq.${id}&to_user=eq.${getMyId()}`, "PATCH", { reaction: smiley });

export function markAsRead(userId) {
  const received = `to_user=eq.${getMyId()}&from_user=eq.${userId}&read_at=is.null`;
  return write(`${MESSAGES}?${received}`, "PATCH", { read_at: new Date().toISOString() });
}

/** Messages reçus et pas encore lus. */
export const fetchUnreadIds = () =>
  read(`${MESSAGES}?select=id&to_user=eq.${getMyId()}&read_at=is.null&limit=${UNREAD_COUNT}`);

/** Morceaux et suites reçus, pas encore ajoutés ni ignorés. */
export function fetchReceivedShares() {
  const columns = "id,from_user,from_pseudo,label,msg,nt,ns,created_at";
  const order = `order=created_at.desc&limit=${RECEIVED_COUNT}`;
  return read(`${SHARES}?select=${columns}&to_user=eq.${getMyId()}&${order}`);
}
/** Envoie un catalogue `{ tunes, sets… }` à un musicien. */
export const sendShare = (userId, { content, label, message }) =>
  write(SHARES, "POST", {
    to_user: userId,
    label,
    msg: message || null,
    nt: content.tunes?.length || 0,
    ns: content.sets?.length || 0,
    payload: content,
  });

/** Contenu d'un partage, ou rien s'il a déjà été ajouté ou ignoré. */
export async function fetchSharePayload(shareId) {
  const [share] = await read(`${SHARES}?select=payload&id=eq.${shareId}`);
  return share?.payload;
}
export const deleteShare = (shareId) => write(`${SHARES}?id=eq.${shareId}`, "DELETE");

/** Pseudos de plusieurs musiciens : `[{ user_id, pseudo }]`. */
export const fetchPseudos = (userIds) =>
  read(`${MEMBERS}?select=user_id,pseudo&user_id=in.(${userIds.join(",")})`);

/** Tous les musiciens qui ont un pseudo. */
export const fetchMusicians = () =>
  read(`${MEMBERS}?select=user_id,pseudo&pseudo=not.is.null&order=pseudo&limit=${MUSICIAN_COUNT}`);

export async function fetchBlockedIds() {
  const blocks = await read(`${BLOCKS}?select=blocked`);
  return blocks.map(({ blocked }) => blocked);
}
export const blockMusician = (userId) => write(BLOCKS, "POST", { blocked: userId });
export const unblockMusician = (userId) => write(`${BLOCKS}?blocked=eq.${userId}`, "DELETE");
