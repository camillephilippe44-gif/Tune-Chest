/** Contenu d'une conversation : bulles des messages et des partages. */
import { last } from "../../shared/lists.js";
import { describeError, getMyId, notify } from "../../bridges/common.js";
import {
  describeMusician,
  getConversation,
  importReceivedCatalogue,
} from "../../bridges/messages.js";
import { countUnreadFrom, mergeThread } from "./grouping.js";
import { checkInbox, removeFromCount } from "./inbox.js";
import {
  deleteShare,
  fetchMessagesWith,
  fetchSharePayload,
  fetchSharesWith,
  markAsRead,
} from "./store.js";
import { render } from "./templates.js";

const INBOX_DELAY_MS = 1500;

/** Relit la conversation ; ne redessine que si quelque chose a changé. */
export async function refreshThread(thread) {
  const userId = thread.dataset.user;
  let messages;
  let shares;
  try {
    [messages, shares] = await Promise.all([fetchMessagesWith(userId), fetchSharesWith(userId)]);
  } catch (error) {
    showNote(thread, describeError(error));
    delete thread.dataset.shown;
    return;
  }
  const items = mergeThread(messages, shares);
  const key = items.map(({ id }) => id).join();
  if (!thread.isConnected || thread.dataset.shown === key) return;
  thread.dataset.shown = key;
  drawItems(thread, items);
  await readNewMessages(messages, userId);
}

function drawItems(thread, items) {
  if (!items.length) {
    showNote(thread, "Pas encore de message. Dis bonjour !");
    return;
  }
  thread.replaceChildren(...items.map((item) => createItem(item)));
  last(thread.children).scrollIntoView({ block: "end" });
}

function showNote(thread, text) {
  const { content, refs } = render("note");
  refs.note.textContent = text;
  thread.replaceChildren(content);
}

function createItem(item) {
  const isMine = item.from_user === getMyId();
  const { content, refs } = render(item.isShare ? "share" : "message");
  refs.bubble.classList.toggle("is-mine", isMine);
  refs.date.textContent = formatDate(item.created_at);
  if (item.isShare) fillShare(refs, item, isMine);
  else refs.body.textContent = item.body;
  return content;
}

function fillShare({ summary, add }, share, isMine) {
  const label = share.label || "des morceaux";
  const count = `${share.nt} morceau${share.nt > 1 ? "x" : ""}`;
  summary.textContent = `📤 ${isMine ? "Tu as envoyé" : "T’a envoyé"} « ${label} » · ${count}`;
  if (isMine) add.remove();
  else add.addEventListener("click", () => addShare(add, share.id));
}

async function addShare(button, shareId) {
  const { id: userId, p: pseudo } = getConversation();
  try {
    const payload = await fetchSharePayload(shareId);
    if (!payload) {
      notify("Ce partage a déjà été ajouté ou ignoré.");
      return;
    }
    const from = describeMusician(userId, pseudo);
    // Annulé : l'envoi reste dans la conversation.
    if (!(await importReceivedCatalogue({ ...payload, from }))) return;
    await deleteShare(shareId);
    checkInbox();
    button.remove();
  } catch (error) {
    notify(describeError(error));
  }
}

async function readNewMessages(messages, userId) {
  const count = countUnreadFrom(messages, userId);
  if (!count) return;
  try {
    await markAsRead(userId);
    removeFromCount(count);
  } catch (error) {
    console.warn("Messages non marqués comme lus", error);
  }
  setTimeout(checkInbox, INBOX_DELAY_MS);
}

const formatDate = (date) =>
  new Date(date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
