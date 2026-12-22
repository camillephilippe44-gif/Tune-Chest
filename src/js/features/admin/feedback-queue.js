/** Envoi des retours. Sans connexion, ils attendent sur l'appareil. */
import { readList, writeList } from "./stored-list.js";
import { sendAnyway } from "./server.js";

const TABLE = "/rest/v1/feedback";
const STORAGE_KEY = "tc_fbq";
const FIRST_SEND_DELAY_MS = 8000;

export const countWaiting = () => readList(STORAGE_KEY).length;
export const sendFeedback = (feedback) => sendAnyway(TABLE, feedback);

export function keepForLater(feedback) {
  writeList(STORAGE_KEY, [...readList(STORAGE_KEY), { ...feedback, at: new Date().toISOString() }]);
}

export async function sendWaitingFeedback() {
  if (!navigator.onLine) return;
  const unsent = [];
  for (const feedback of readList(STORAGE_KEY)) {
    const { at: createdAt, ...content } = feedback;
    try {
      await sendFeedback({ ...content, ...(createdAt && { created_at: createdAt }) });
    } catch {
      unsent.push(feedback);
    }
  }
  writeList(STORAGE_KEY, unsent);
}

export function startSendingFeedback() {
  setTimeout(sendWaitingFeedback, FIRST_SEND_DELAY_MS);
  window.addEventListener("online", sendWaitingFeedback);
}
