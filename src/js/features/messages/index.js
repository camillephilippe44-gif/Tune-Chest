/** Messages : conversations, messages d'un musicien, partages reçus, musiciens bloqués. */
import { provide } from "../../bridges/registry.js";
import { getActiveTab, openTab, rememberPlace, scrollToTop } from "../../bridges/common.js";
import { getConversation, setConversation } from "../../bridges/messages.js";
import { drawBlockedMusicians } from "./blocked.js";
import { showConversations } from "./conversations.js";
import { fetchReplies, sendReply } from "./feedback-replies.js";
import { checkInbox, countWaiting, forgetInbox, showCount, startInbox } from "./inbox.js";
import { openSendDialog } from "./send/send-dialog.js";
import { sendMessage } from "./store.js";
import { showThread } from "./thread.js";

const TAB = "inb";

function showMessages() {
  return getConversation() ? showThread(showMessages) : showConversations(openConversation);
}

/** `topic` : morceau dont on veut parler. */
function openConversation(userId, pseudo, topic = "") {
  if (getActiveTab() !== TAB) rememberPlace();
  setConversation({ id: userId, p: pseudo, topic });
  openTab(TAB);
  scrollToTop();
}

// Pour les autres écrans (js/bridges/screens.js).
provide({
  showMessagesScreen: showMessages,
  openConversation,
  sendMessage,
  drawBlockedMusicians,
  feedbackReplies: { fetch: fetchReplies, send: sendReply },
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
  openTab(TAB);
  scrollToTop();
});
