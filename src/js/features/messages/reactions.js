/** Réaction à un message reçu, gardée avec le message (supabase/2026-12-28-reactions.sql). */
import { describeError, notify } from "../../bridges/common.js";
import { mountReactions } from "../../shared/reactions/reactions.js";
import { setReaction } from "./store.js";

/** `refs` : le message affiché ; `onChange` : la conversation est à relire. */
export function fillReaction(refs, message, { isMine, onChange }) {
  mountReactions(refs, {
    // Tant que le serveur ne garde pas les réactions, les messages n'ont pas ce champ.
    canReact: !isMine && "reaction" in message,
    list: () => (message.reaction ? [{ smiley: message.reaction, count: 1, isMine: !isMine }] : []),
    async choose(smiley) {
      try {
        await setReaction(message.id, smiley);
        await onChange();
      } catch (error) {
        notify(describeError(error));
      }
    },
  });
}
