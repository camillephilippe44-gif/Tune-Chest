/** Partages sur le serveur : contenu, membres, invitations. */
import { requestServer } from "../../bridges/common.js";
import { allowAccents } from "./musician-search.js";

const EXACT_LIMIT = 30;
const WIDE_LIMIT = 200;

const DOCUMENTS = "/rest/v1/shared_docs";
const MEMBERS = "/rest/v1/doc_members";
const NO_ANSWER = { Prefer: "return=minimal" };

const callFunction = (path, parameters) =>
  requestServer(path, { method: "POST", body: JSON.stringify(parameters) });

const INFORMATION = "rev,updated_at,updated_by,owner";

async function readDocument(id, columns) {
  const [document] = (await requestServer(`${DOCUMENTS}?select=${columns}&id=eq.${id}`)) || [];
  return document;
}

/** `{ rev, data, updated_at, updated_by, owner }`, ou rien si le partage n'existe plus. */
export const fetchDocument = (id) => readDocument(id, `${INFORMATION},data`);

/** Pareil, mais sans `data` si `knownRevision` est la dernière : rien de lourd à télécharger. */
export async function fetchDocumentIfChanged(id, knownRevision) {
  if (knownRevision === undefined) return fetchDocument(id);
  const information = await readDocument(id, INFORMATION);
  return !information || information.rev === knownRevision ? information : fetchDocument(id);
}
/** Programmes donnés avec ce répertoire, sans télécharger ses morceaux. */
export async function fetchLinkedPrograms(id) {
  return (await readDocument(id, "progs:data->progs"))?.progs || [];
}
/** Rend l'identifiant du nouveau partage. */
export const createDocument = (kind, title, data) =>
  callFunction("/rest/v1/rpc/tc_doc_create", { p_kind: kind, p_title: title, p_data: data });
/** Rend le nouveau numéro de version, ou un nombre négatif si `revision` n'est plus la dernière. */
export const pushDocument = (id, revision, data, title) =>
  callFunction("/rest/v1/rpc/tc_doc_push", {
    p_id: id,
    p_rev: revision,
    p_data: data,
    p_title: title,
  });
export const deleteDocument = (id) =>
  requestServer(`${DOCUMENTS}?id=eq.${id}`, { method: "DELETE", headers: NO_ANSWER });

// Membres : `{ user_id, pseudo, role, status }`
export async function fetchMembers(id) {
  const columns = "user_id,pseudo,role,status";
  const query = `select=${columns}&doc_id=eq.${id}&order=created_at`;
  return (await requestServer(`${MEMBERS}?${query}`)) || [];
}
const selectMember = (id, userId) => `${MEMBERS}?doc_id=eq.${id}&user_id=eq.${userId}`;
export const inviteMember = (id, userId) =>
  requestServer(MEMBERS, {
    method: "POST",
    headers: NO_ANSWER,
    body: JSON.stringify({ doc_id: id, user_id: userId }),
  });
export const removeMember = (id, userId) =>
  requestServer(selectMember(id, userId), { method: "DELETE", headers: NO_ANSWER });
export const acceptInvitation = (id, userId) =>
  requestServer(selectMember(id, userId), {
    method: "PATCH",
    headers: NO_ANSWER,
    body: JSON.stringify({ status: "joined" }),
  });

/** Donne ou retire le rôle d'administrateur ; le créateur seulement. */
export const setAdmin = (id, userId, isAdmin) =>
  callFunction("/rest/v1/rpc/tc_doc_set_admin", { p_doc: id, p_user: userId, p_admin: isAdmin });

/** Invitations reçues : `{ doc_id, invited_by, shared_docs: { title, kind } }`. */
export async function fetchInvitations(userId) {
  const columns = "doc_id,invited_by,shared_docs(title,kind)";
  const query = `select=${columns}&user_id=eq.${userId}&status=eq.invited`;
  return (await requestServer(`${MEMBERS}?${query}`)) || [];
}

/**
 * Musiciens dont le pseudo, le prénom ou le nom contient `word`, avec ou sans ses accents : la
 * recherche élargie rapporte trop de monde, à trier ensuite (`filterMusicians`).
 */
export async function searchMusicians(word) {
  const [exact, wide] = await Promise.all([
    findMembers(word, EXACT_LIMIT),
    findMembers(allowAccents(word), WIDE_LIMIT),
  ]);
  return [...new Map([...exact, ...wide].map((member) => [member.user_id, member])).values()];
}

async function findMembers(text, limit) {
  const pattern = encodeURIComponent(`*${text}*`);
  const filter = ["pseudo", "prenom", "nom"].map((field) => `${field}.ilike.${pattern}`).join(",");
  const path = `/rest/v1/members?select=user_id,pseudo,prenom,nom&order=pseudo&limit=${limit}`;
  return (await requestServer(`${path}&or=(${filter})`)) || [];
}
