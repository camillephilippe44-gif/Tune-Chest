/** Messages : conversations, messages d'un musicien, partages reçus, musiciens bloqués. */
import { exposeToLegacy, openTab, scrollToTop } from "../../shared/legacy.js";
import { getConversation, setConversation } from "../../shared/legacy-messages.js";
import { drawBlockedMusicians } from "./blocked.js";
import { showConversations } from "./conversations.js";
import { checkInbox, countWaiting, forgetInbox, showCount, startInbox } from "./inbox.js";
import { openSendDialog } from "./send/send-dialog.js";
import { showThread } from "./thread.js";

function showMessages() {
  return getConversation() ? showThread(showMessages) : showConversations(openConversation);
}

function openConversation(userId, pseudo) {
  setConversation({ id: userId, p: pseudo });
  openTab("inb");
  scrollToTop();
}

// Anciens noms, utilisés par js/shared/legacy-screens.js.
exposeToLegacy({
  vMsg: showMessages,
  msgOpen: openConversation,
  blocksRow: drawBlockedMusicians,
  // Autres écrans, par js/shared/legacy-account.js et legacy-songs.js
  Inbox: {
    check: checkInbox,
    count: countWaiting,
    forget() {
      setConversation(null);
      forgetInbox();
    },
    openSendDialog,
    showCount,
  },
});

startInbox(() => {
  openTab("inb");
  scrollToTop();
});
