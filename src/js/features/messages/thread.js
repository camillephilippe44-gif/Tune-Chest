/** Conversation avec un musicien : messages, partages, envoi. */
import { createAvatar } from "../../shared/avatar/avatar.js";
import {
  confirmAction,
  describeError,
  getActiveTab,
  getFullName,
  getScreenRoot,
  isSignedIn,
  notify,
  showScreen,
  toast,
} from "../../bridges/common.js";
import {
  getConversation,
  isNameLoaded,
  loadProfiles,
  setConversation,
} from "../../bridges/messages.js";
import { createMessageEditing } from "./message-editing.js";
import { mountSmileyPanel } from "./smiley-panel.js";
import { blockMusician, sendMessage } from "./store.js";
import { render } from "./templates.js";
import { MENU_EVENT, refreshThread } from "./thread-items.js";
import { mountTopicBar } from "./topic-bar.js";
import { writeTopic } from "./topics.js";

const AVATAR_SIZE = 32;
const REFRESH_MS = 8000;
const BLOCK_CONSEQUENCE =
  "Il ne pourra plus t’écrire, et la conversation disparaît de ta liste. (Débloquer : ⚙ → 👤 Compte.)";

let timer = null;

export async function showThread(showMessages) {
  if (!isSignedIn()) {
    setConversation(null);
    showMessages();
    return;
  }
  const { id: userId } = getConversation();
  const shown = getScreenRoot().querySelector(".messages-thread");
  if (shown?.dataset.user === userId) {
    await refreshThread(shown);
    return;
  }
  const { content, refs } = render("thread");
  refs.thread.dataset.user = userId;
  fillHeader(refs);
  mountActions(refs, showMessages);
  mountTopicBar(refs, () => refreshThread(refs.thread));
  showScreen(content);
  startRefreshing(refs.thread);
  await refreshThread(refs.thread);
}

function fillHeader(refs) {
  const { id: userId, p: pseudo } = getConversation();
  refs.pseudo.textContent = pseudo || "?";
  const showProfile = () => {
    refs.avatar.replaceChildren(createAvatar(userId, pseudo, AVATAR_SIZE));
    refs.fullName.textContent = getFullName(userId);
  };
  showProfile();
  if (isNameLoaded(userId)) return;
  loadProfiles([userId])
    .then(showProfile)
    .catch((error) => console.warn("Profil non chargé", error));
}

function mountActions(refs, showMessages) {
  const { thread, back, block, text, send } = refs;
  mountSmileyPanel(refs);
  const editing = createMessageEditing(refs, () => refreshThread(thread));
  const leave = () => {
    clearInterval(timer);
    setConversation(null);
    showMessages();
  };
  const sendText = () => sendWrittenText(refs, editing);
  back.addEventListener("click", leave);
  block.addEventListener("click", () => blockAfterConfirmation(leave));
  send.addEventListener("click", sendText);
  thread.addEventListener(MENU_EVENT, ({ detail: message }) => editing.openMenu(message));
  text.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && editing.isEditing()) {
      event.preventDefault();
      editing.cancel();
      return;
    }
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    sendText();
  });
}

async function blockAfterConfirmation(leave) {
  const { id: userId, p: pseudo } = getConversation();
  const question = `Bloquer ${pseudo || "ce musicien"} ? ${BLOCK_CONSEQUENCE}`;
  if (!(await confirmAction(question))) return;
  try {
    await blockMusician(userId);
    leave();
    toast("🚫 Bloqué", pseudo || "");
  } catch (error) {
    notify(describeError(error));
  }
}

async function sendWrittenText({ thread, text, send }, editing) {
  const body = text.value.trim();
  if (!body || send.disabled) return;
  send.disabled = true;
  try {
    if (editing.isEditing()) await editing.save(body);
    else {
      await sendMessage(thread.dataset.user, writeTopic(getConversation().topic, body));
      text.value = "";
    }
    await refreshThread(thread);
  } catch (error) {
    notify(describeError(error));
  }
  send.disabled = false;
  text.focus();
}

/** Va chercher les nouveaux messages tant que la conversation est affichée. */
function startRefreshing(thread) {
  clearInterval(timer);
  timer = setInterval(() => {
    if (!thread.isConnected || getActiveTab() !== "inb") clearInterval(timer);
    else if (!document.hidden) refreshThread(thread);
  }, REFRESH_MS);
}
