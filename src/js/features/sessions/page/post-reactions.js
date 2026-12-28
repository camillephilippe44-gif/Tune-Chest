/** Réactions aux messages d'une session : une par personne (supabase/2026-12-28-reactions.sql). */
import { describeError, getMyId, notify } from "../../../bridges/common.js";
import { countReactions, replaceReaction } from "../../../shared/reactions/counts.js";
import { mountReactions } from "../../../shared/reactions/reactions.js";
import { removeMyReaction, saveMyReaction } from "../store.js";

/** `refs` : le message affiché. Le message que l'on est en train d'écrire n'est pas touché. */
export function fillPostReactions(refs, post) {
  mountReactions(refs, {
    // Tant que le serveur ne garde pas les réactions, les messages n'ont pas ce champ.
    canReact: Boolean(post.reactions) && post.user_id !== getMyId(),
    list: () => countReactions(post.reactions || [], getMyId()),
    async choose(smiley) {
      try {
        await (smiley ? saveMyReaction(post.id, smiley) : removeMyReaction(post.id));
        post.reactions = replaceReaction(post.reactions, getMyId(), smiley);
      } catch (error) {
        notify(describeError(error));
      }
    },
  });
}
