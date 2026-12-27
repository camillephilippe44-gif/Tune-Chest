/**
 * Invitations des remplaçants sur le serveur (table `band_guests`, voir
 * supabase/2026-12-27-remplacants.sql) : `{ id, event_id, guest, guest_pseudo, status, data }`.
 */
import { requestServer } from "../../../bridges/common.js";

const TABLE = "/rest/v1/band_guests";
const NO_ANSWER = { Prefer: "return=minimal" };
/** Réponses du serveur quand la table n'existe pas encore. */
const MISSING_TABLE = ["PGRST205", "42P01"];

export const isNotReady = ({ code, status }) => MISSING_TABLE.includes(code) || status === 404;

const readRows = async (documentId, columns) =>
  (await requestServer(`${TABLE}?select=${columns}&doc_id=eq.${documentId}&order=created_at`)) ||
  [];
export const fetchCalls = (documentId) =>
  readRows(documentId, "id,event_id,guest,guest_pseudo,status");
export const fetchCopies = (documentId) => readRows(documentId, "id,event_id,data");

export const invite = (documentId, eventId, userId, copy) =>
  requestServer(TABLE, {
    method: "POST",
    headers: NO_ANSWER,
    body: JSON.stringify({ doc_id: documentId, event_id: eventId, guest: userId, data: copy }),
  });
export const updateCopy = (id, copy) =>
  requestServer(`${TABLE}?id=eq.${id}`, {
    method: "PATCH",
    headers: NO_ANSWER,
    body: JSON.stringify({ data: copy }),
  });
export const cancelCall = (id) =>
  requestServer(`${TABLE}?id=eq.${id}`, { method: "DELETE", headers: NO_ANSWER });
