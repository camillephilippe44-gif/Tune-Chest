/** Titres que j'ai réglés à part pour le Live (my-live.js, my-heads.js), tous groupes confondus. */
import { listLiveChoiceKeys } from "./live-choices.js";
import { forgetOwnHead, hasOwnHead } from "./my-heads.js";
import { forgetOwnParts, hasOwnParts } from "./my-live.js";

const listOwnKeys = () => listLiveChoiceKeys().filter((key) => hasOwnParts(key) || hasOwnHead(key));
export const countOwnChoices = () => listOwnKeys().length;

/** Tous suivent de nouveau mon réglage ; la partie de grille ou de partition choisie est gardée. */
export function forgetOwnChoices() {
  for (const key of listOwnKeys()) {
    forgetOwnParts(key);
    forgetOwnHead(key);
  }
}
