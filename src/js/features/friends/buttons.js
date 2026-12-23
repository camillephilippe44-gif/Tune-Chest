/** Boutons « ＋ Ami », « Accepter »… à côté d'un musicien. */
import { toHtml } from "../../shared/dom.js";
import { getMyId } from "../../bridges/common.js";
import { FRIEND, REFUSED_BY_ME, REQUEST_RECEIVED, REQUEST_SENT } from "./relations.js";
import { getStatus } from "./store.js";
import { render } from "./templates.js";

const TEMPLATES = {
  [FRIEND]: "is-friend",
  [REQUEST_SENT]: "request-sent",
  [REQUEST_RECEIVED]: "request-received",
  [REFUSED_BY_ME]: "accept-after-refusal",
};

/** Texte HTML des boutons, vide s'il n'y a rien à proposer. */
export function createButtonsHtml(userId) {
  const me = getMyId();
  if (!me || userId === me) return "";
  return toHtml(render(TEMPLATES[getStatus(userId)] || "add-friend").content);
}
