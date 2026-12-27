/** Messages : conversations, messages d'un musicien, partages reçus, musiciens bloqués. */
import { provide } from "../../bridges/registry.js";
import { openTab, scrollToTop } from "../../bridges/common.js";
import { getConversation, setConversation } from "../../bridges/messages.js";
import { drawBlockedMusicians } from "./blocked.js";
import { showConversations } from "./conversations.js";
import { checkInbox, countWaiting, forgetInbox, showCount, startInbox } from "./inbox.js";
import { openSendDialog } from "./send/send-dialog.js";
import { sendMessage } from "./store.js";
import { showThread } from "./thread.js";

function showMessages() {
  return getConversation() ? showThread(showMessages) : showConversations(openConversation);
}

function openConversation(userId, pseudo) {
  setConversation({ id: userId, p: pseudo });
  openTab("inb");
  scrollToTop();
}

// Pour les autres écrans (js/bridges/screens.js).
provide({
  showMessagesScreen: showMessages,
  openConversation,
  sendMessage,
  drawBlockedMusicians,
  // Autres écrans, par js/bridges/account.js et legacy-songs.js
  inbox: {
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
