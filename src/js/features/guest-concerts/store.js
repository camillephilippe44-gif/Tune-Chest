/**
 * Concerts reçus : `{ id, status, data, created_by, created_pseudo }`, gardés sur l'appareil pour
 * se lire sans connexion. `data` est décrit dans js/features/band/substitutes/concert-copy.js.
 */
import { getMyId, isSignedIn, requestServer } from "../../bridges/common.js";
import { sendMessageToFriend } from "../../bridges/messages.js";
import { isSameData } from "../../shared/merge.js";
import { readSetting, removeSetting, writeSetting } from "../../shared/storage.js";
import { isWaiting } from "./concerts.js";

const TABLE = "/rest/v1/band_guests";
const COLUMNS = "id,status,data,created_by,created_pseudo";
const CONCERTS_KEY = "tc_gcv";
const SEEN_KEY = "tc_gcs";

let concerts = readSetting(CONCERTS_KEY, []);
export const getConcerts = () => (isSignedIn() ? concerts : []);
export const findConcert = (id) => concerts.find((concert) => concert.id === id);

export function forget() {
  concerts = [];
  removeSetting(CONCERTS_KEY);
  removeSetting(SEEN_KEY);
}

/** Relit la liste. Sans connexion, ou avant l'ouverture du service, garde celle de l'appareil. */
export async function loadConcerts() {
  const me = isSignedIn() && getMyId();
  if (!me) return;
  try {
    const query = `select=${COLUMNS}&guest=eq.${me}&order=created_at`;
    concerts = (await requestServer(`${TABLE}?${query}`)) || [];
    writeSetting(CONCERTS_KEY, concerts);
  } catch (error) {
    console.warn("Remplacements non relus", error);
  }
}

export async function countInvitations() {
  await loadConcerts();
  return getConcerts().filter((concert) => isWaiting(concert)).length;
}

/** Répond, et prévient celui qui a appelé. `message` : ce qu'il reçoit s'ils sont amis. */
export async function answer(concert, isAvailable, message) {
  await requestServer("/rest/v1/rpc/tc_guest_answer", {
    method: "POST",
    body: JSON.stringify({ p_id: concert.id, p_yes: isAvailable }),
  });
  if (concert.created_by) sendMessageToFriend(concert.created_by, message);
  await loadConcerts();
}

export async function removeConcert({ id }) {
  await requestServer(`${TABLE}?id=eq.${id}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  await loadConcerts();
}

// Changements depuis la dernière visite
const readSeen = () => readSetting(SEEN_KEY, {});
/** Les pseudos des membres ne servent qu'à écrire les prénoms : ce n'est pas un changement. */
const withoutMembers = ({ mb, ...data }) => data;
export const hasChanged = ({ id, data }) => {
  const seen = readSeen()[id];
  return Boolean(seen) && !isSameData(withoutMembers(seen), withoutMembers(data));
};
export function markAsSeen({ id, data }) {
  const known = Object.entries(readSeen()).filter(([knownId]) => findConcert(knownId));
  writeSetting(SEEN_KEY, { ...Object.fromEntries(known), [id]: data });
}
