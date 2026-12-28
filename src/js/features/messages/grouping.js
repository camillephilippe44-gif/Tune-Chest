/** Messages rangés par conversation, et fil d'une conversation : calculs purs, testés. */

/**
 * Une conversation par musicien, la plus récente d'abord : `{ userId, pseudo, latest, unread }`.
 * `messages` va du plus récent au plus ancien ; `pseudo` est vide s'il n'a jamais écrit.
 */
export function groupByMusician(messages, myId, blockedIds) {
  const blocked = new Set(blockedIds);
  const conversations = new Map();
  for (const message of messages) {
    const isMine = message.from_user === myId;
    const userId = isMine ? message.to_user : message.from_user;
    if (blocked.has(userId)) continue;
    if (!conversations.has(userId)) {
      conversations.set(userId, { userId, pseudo: "", latest: message, unread: 0 });
    }
    const conversation = conversations.get(userId);
    if (!isMine) conversation.pseudo ||= message.from_pseudo || "";
    if (message.to_user === myId && !message.read_at) conversation.unread += 1;
  }
  return [...conversations.values()];
}

/** Messages et partages mêlés, dans l'ordre des dates. `isShare` les distingue. */
export function mergeThread(messages, shares) {
  return [
    ...messages.map((message) => ({ ...message, isShare: false })),
    ...shares.map((share) => ({ ...share, isShare: true })),
  ].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

export const countUnreadFrom = (messages, userId) =>
  messages.filter((message) => message.from_user === userId && !message.read_at).length;

/** Change dès qu'il faut redessiner la conversation : message nouveau, corrigé, ou réaction. */
export const createThreadKey = (topic, items) =>
  [
    topic,
    ...items.map(({ id, edited_at: date, reaction }) => `${id}${date || ""}${reaction || ""}`),
  ].join();
