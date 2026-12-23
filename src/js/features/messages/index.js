/** Messages : conversations, messages d'un musicien, partages reçus, musiciens bloqués. */
import { exposeToLegacy, openTab, scrollToTop } from "../../shared/legacy.js";
import { getConversation, setConversation } from "../../shared/legacy-messages.js";
import { drawBlockedMusicians } from "./blocked.js";
import { showConversations } from "./conversations.js";
import { showThread } from "./thread.js";

function showMessages() {
  return getConversation() ? showThread(showMessages) : showConversations(openConversation);
}

function openConversation(userId, pseudo) {
  setConversation({ id: userId, p: pseudo });
  openTab("inb");
  scrollToTop();
}

// Anciens noms, utilisés par js/features/community/ et js/legacy/07-catalogue.js.
exposeToLegacy({
  vMsg: showMessages,
  msgOpen: openConversation,
  blocksRow: drawBlockedMusicians,
});
