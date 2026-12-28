/** Sessions et concerts : lecture et changements sur le serveur. */
import { getMyId, requestServer } from "../../bridges/common.js";

const SESSIONS = "/rest/v1/sessions";
const MEMBERS = "/rest/v1/session_members";
const ADMINS = "/rest/v1/session_admins";
const ANSWERS = "/rest/v1/session_rsvp";
const POSTS = "/rest/v1/session_posts";
const REACTIONS = "/rest/v1/session_reactions";
/** Réponse du serveur quand la table des réactions n'est pas installée. */
const UNKNOWN_RELATION = "PGRST200";
const REPERTOIRES = "/rest/v1/session_rep";
const CATALOGUES = "/rest/v1/public_catalogs";
const MUSICIANS = "/rest/v1/members";

const read = async (path) => (await requestServer(path)) || [];
const write = (path, method, body, preference = "return=minimal") =>
  requestServer(path, {
    method,
    headers: { Prefer: preference },
    body: body && JSON.stringify(body),
  });

/** Toutes les sessions, avec leur nombre d'inscrits. */
export async function fetchSessions() {
  const [sessions, members] = await Promise.all([
    read(`${SESSIONS}?select=*&order=name`),
    read(`${MEMBERS}?select=session_id,user_id`),
  ]);
  const me = getMyId();
  return sessions.map((session) => {
    const own = members.filter(({ session_id: id }) => id === session.id);
    const isMember = own.some(({ user_id: userId }) => userId === me);
    return { ...session, memberCount: own.length, isMember };
  });
}
/** Rend la session créée. */
export async function createSession(session) {
  const [created] = (await write(SESSIONS, "POST", session, "return=representation")) || [];
  return created;
}
export const updateSession = (id, changes) => write(`${SESSIONS}?id=eq.${id}`, "PATCH", changes);
export const deleteSession = (id) => write(`${SESSIONS}?id=eq.${id}`, "DELETE");

// Inscrits et administrateurs
export const fetchMembers = (sessionId) =>
  read(`${MEMBERS}?select=user_id,pseudo&session_id=eq.${sessionId}&order=joined_at`);
export const addMe = (sessionId) => write(MEMBERS, "POST", { session_id: sessionId });
export const removeMe = (sessionId) =>
  write(`${MEMBERS}?session_id=eq.${sessionId}&user_id=eq.${getMyId()}`, "DELETE");

export const fetchAdmins = (sessionId) =>
  read(`${ADMINS}?select=user_id,pseudo&session_id=eq.${sessionId}`);
export const addAdmin = (sessionId, userId) =>
  write(ADMINS, "POST", { session_id: sessionId, user_id: userId });
export const removeAdmin = (sessionId, userId) =>
  write(`${ADMINS}?session_id=eq.${sessionId}&user_id=eq.${userId}`, "DELETE");

// Présence à une date, écrite « 2026-12-25 »
export const fetchAnswers = (sessionId, day) =>
  read(`${ANSWERS}?select=user_id,pseudo,going&session_id=eq.${sessionId}&occ=eq.${day}`);
export const answerPresence = (sessionId, day, isGoing) =>
  replace(`${ANSWERS}?on_conflict=session_id,user_id,occ`, {
    session_id: sessionId,
    user_id: getMyId(),
    occ: day,
    going: isGoing,
  });

/** Ajoute une ligne, ou remplace celle qui existe. */
const replace = (path, body) =>
  write(path, "POST", body, "resolution=merge-duplicates,return=minimal");

// Discussion et annonces
/** `reactions` : `[{ user_id, smiley }]`, absent si le serveur ne les garde pas encore. */
export async function fetchPosts(sessionId) {
  const columns = "id,user_id,pseudo,body,announce,until,created_at";
  const reactions = "reactions:session_reactions(user_id,smiley)";
  const filter = `session_id=eq.${sessionId}&order=created_at.asc&limit=200`;
  try {
    return await read(`${POSTS}?select=${columns},${reactions}&${filter}`);
  } catch (error) {
    if (error.code !== UNKNOWN_RELATION) throw error;
    return read(`${POSTS}?select=${columns}&${filter}`);
  }
}
export function fetchAnnouncements() {
  const columns = "session_id,body,until,created_at,announce";
  const order = "order=created_at.desc&limit=200";
  return read(`${POSTS}?select=${columns}&announce=is.true&${order}`);
}
/** `until` : dernier jour d'une annonce, ou rien. */
export const sendPost = (sessionId, { body, isAnnouncement, until }) =>
  write(POSTS, "POST", { session_id: sessionId, body, announce: isAnnouncement, until });
export const deletePost = (id) => write(`${POSTS}?id=eq.${id}`, "DELETE");

export const saveMyReaction = (postId, smiley) =>
  replace(`${REACTIONS}?on_conflict=post_id,user_id`, {
    post_id: postId,
    user_id: getMyId(),
    smiley,
  });
export const removeMyReaction = (postId) =>
  write(`${REACTIONS}?post_id=eq.${postId}&user_id=eq.${getMyId()}`, "DELETE");

// Répertoires
/** Répertoire choisi : `{ tunes, sets, updatedBy, updatedAt }`. */
export async function fetchRepertoire(sessionId) {
  const columns = "data,updated_by,updated_at";
  const [row] = await read(`${REPERTOIRES}?select=${columns}&session_id=eq.${sessionId}`);
  const { tunes = [], sets = [] } = row?.data || {};
  return { tunes, sets, updatedBy: row?.updated_by, updatedAt: row?.updated_at };
}
export const saveRepertoire = (sessionId, { tunes, sets }) =>
  replace(`${REPERTOIRES}?on_conflict=session_id`, {
    session_id: sessionId,
    data: { tunes, sets },
  });
/** Catalogues visibles de plusieurs musiciens. */
export const fetchCatalogues = (userIds) =>
  userIds.length
    ? read(`${CATALOGUES}?select=user_id,pseudo,data&user_id=in.(${userIds.join(",")})`)
    : Promise.resolve([]);

export const fetchMusicians = () =>
  read(`${MUSICIANS}?select=user_id,pseudo&pseudo=not.is.null&order=pseudo&limit=1000`);

export const isDuplicate = (error) => /duplicate|23505/.test(`${error.message}${error.code}`);
