/** Envoie les plantages notés sur l'appareil (js/services/error-log.js les ajoute à la liste). */
import { getVersionCode } from "../../shared/legacy.js";
import { getDeviceKind } from "../../shared/legacy-account.js";
import { isMissingFromServer, sendAnyway } from "./server.js";
import { readList, writeList } from "./stored-list.js";

const TABLE = "/rest/v1/app_errors";
const STORAGE_KEY = "tc_errq";
const FIRST_SEND_DELAY_MS = 10000;
const MAX_USER_AGENT_LENGTH = 200;

/** Inutile de réessayer avant le prochain démarrage si le serveur n'a pas de journal. */
let isDisabled = false;

export async function sendErrors() {
  const errors = readList(STORAGE_KEY);
  if (isDisabled || !navigator.onLine || !errors.length) return;
  const context = {
    app_version: getVersionCode(),
    device: getDeviceKind(),
    ua: navigator.userAgent.slice(0, MAX_USER_AGENT_LENGTH),
  };
  try {
    await sendAnyway(
      TABLE,
      errors.map((error) => ({ ...error, ...context })),
    );
  } catch (error) {
    isDisabled = isMissingFromServer(error, "app_errors");
    return;
  }
  // D'autres erreurs ont pu arriver pendant l'envoi : elles restent dans la liste.
  writeList(STORAGE_KEY, readList(STORAGE_KEY).slice(errors.length));
}

export function startSendingErrors() {
  setTimeout(sendErrors, FIRST_SEND_DELAY_MS);
  window.addEventListener("online", sendErrors);
}
