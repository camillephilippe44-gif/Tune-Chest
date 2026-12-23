/** Messages et blocages : lecture et changements sur le serveur. */
import { getMyId, requestServer } from "../../shared/legacy.js";

const MESSAGES = "/rest/v1/messages";
const SHARES = "/rest/v1/shares";
const BLOCKS = "/rest/v1/blocks";
const MEMBERS = "/rest/v1/members";
const LATEST_COUNT = 400;
const THREAD_COUNT = 300;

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
  const columns = "id,from_user,body,created_at,read_at";
  const order = `order=created_at.asc&limit=${THREAD_COUNT}`;
  return read(`${MESSAGES}?select=${columns}&${betweenMeAnd(userId)}&${order}`);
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

export function markAsRead(userId) {
  const received = `to_user=eq.${getMyId()}&from_user=eq.${userId}&read_at=is.null`;
  return write(`${MESSAGES}?${received}`, "PATCH", { read_at: new Date().toISOString() });
}

/** Contenu d'un partage, ou rien s'il a déjà été ajouté ou ignoré. */
export async function fetchSharePayload(shareId) {
  const [share] = await read(`${SHARES}?select=payload&id=eq.${shareId}`);
  return share?.payload;
}
export const deleteShare = (shareId) => write(`${SHARES}?id=eq.${shareId}`, "DELETE");

/** Pseudos de plusieurs musiciens : `[{ user_id, pseudo }]`. */
export const fetchPseudos = (userIds) =>
  read(`${MEMBERS}?select=user_id,pseudo&user_id=in.(${userIds.join(",")})`);

export async function fetchBlockedIds() {
  const blocks = await read(`${BLOCKS}?select=blocked`);
  return blocks.map(({ blocked }) => blocked);
}
export const blockMusician = (userId) => write(BLOCKS, "POST", { blocked: userId });
export const unblockMusician = (userId) => write(`${BLOCKS}?blocked=eq.${userId}`, "DELETE");
