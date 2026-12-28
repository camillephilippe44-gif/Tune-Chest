/** Réactions à un message : calculs purs. */

/** Une ligne par smiley, dans l'ordre d'arrivée : `[{ smiley, count, isMine }]`. */
export function countReactions(reactions, myId) {
  const counts = new Map();
  for (const { user_id: userId, smiley } of reactions) {
    const line = counts.get(smiley) || { smiley, count: 0, isMine: false };
    line.count += 1;
    line.isMine ||= userId === myId;
    counts.set(smiley, line);
  }
  return [...counts.values()];
}

/** Une personne n'a qu'une réaction par message ; `smiley` vaut `null` pour la retirer. */
export function replaceReaction(reactions, myId, smiley) {
  const others = reactions.filter(({ user_id: userId }) => userId !== myId);
  return smiley ? [...others, { user_id: myId, smiley }] : others;
}
