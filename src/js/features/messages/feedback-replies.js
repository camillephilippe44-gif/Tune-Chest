/** Réponses de l'administrateur aux retours : des messages ordinaires, dont le sujet est le retour. */
import { getMyId } from "../../bridges/common.js";
import { fetchFeedbackMessages, sendMessage } from "./store.js";
import { nameFeedbackTopic, readFeedbackId, readTopic, writeTopic } from "./topics.js";

/** `Map(numéro du retour → [{ isMine, text, date }])`, du plus ancien au plus récent. */
export async function fetchReplies() {
  const me = getMyId();
  const replies = new Map();
  for (const message of await fetchFeedbackMessages()) {
    const { topic, text } = readTopic(message.body);
    const feedbackId = readFeedbackId(topic);
    const reply = { isMine: message.from_user === me, text, date: message.created_at };
    replies.set(feedbackId, [...(replies.get(feedbackId) || []), reply]);
  }
  return replies;
}

export const sendReply = (feedback, text) =>
  sendMessage(feedback.user_id, writeTopic(nameFeedbackTopic(feedback), text));
