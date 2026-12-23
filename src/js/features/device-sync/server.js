/** Catalogue du compte sur le serveur, avec son numéro de version. */
import { requestServer } from "../../shared/legacy.js";
import { getDeviceKind } from "../../shared/legacy-account.js";

const STATE = "/rest/v1/sync_state";

/** Numéro de la dernière version ; rien si le compte n'a pas encore de catalogue. */
export async function fetchRevision() {
  const [state] = (await requestServer(`${STATE}?select=rev`)) || [];
  return state?.rev;
}

/** `{ rev, data }`, ou `null` si le compte n'a pas encore de catalogue. */
export async function fetchVersion() {
  const [state] = (await requestServer(`${STATE}?select=rev,data`)) || [];
  return state || null;
}

/** Rend le nouveau numéro, ou un nombre négatif si un autre appareil a envoyé le sien avant. */
export const pushVersion = (revision, data) =>
  requestServer("/rest/v1/rpc/tc_sync_push", {
    method: "POST",
    body: JSON.stringify({ p_rev: revision, p_data: data, p_dev: getDeviceKind() }),
  });
