/** Contenu d'une conversation : bulles des messages et des partages. */
import { last } from "../../shared/lists.js";
import { describeError, getMyId, notify } from "../../bridges/common.js";
import {
  describeMusician,
  getConversation,
  importReceivedCatalogue,
} from "../../bridges/messages.js";
import { countUnreadFrom, createThreadKey, mergeThread } from "./grouping.js";
import { checkInbox, removeFromCount } from "./inbox.js";
import { fillReaction } from "./reactions.js";
import {
  deleteShare,
  fetchMessagesWith,
  fetchSharePayload,
  fetchSharesWith,
  markAsRead,
} from "./store.js";
import { render } from "./templates.js";
import { chooseTopic } from "./topic-bar.js";
import { getTopic, hasOnlySmileys, keepTopic, readTopic, showTopic } from "./topics.js";

/** Événement envoyé par une bulle : `detail` est mon message, à corriger ou à supprimer. */
export const MENU_EVENT = "message-menu";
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
  const all = mergeThread(messages, shares);
  const { topic = "" } = getConversation() || {};
  const items = keepTopic(all, topic);
  const key = createThreadKey(topic, items);
  if (!thread.isConnected || thread.dataset.shown === key) return;
  thread.dataset.shown = key;
  drawItems(thread, items, topic);
  // Un message non lu sur autre chose reste à lire.
  const shown = new Set(items.map(({ id }) => id));
  const hidden = messages.filter(({ id }) => !shown.has(id));
  if (!countUnreadFrom(hidden, userId)) await readNewMessages(messages, userId);
}

function drawItems(thread, items, topic) {
  if (!items.length) {
    const note = topic
      ? "Pas encore de message sur ce morceau."
      : "Pas encore de message. Dis bonjour !";
    showNote(thread, note);
    return;
  }
  const onChange = () => refreshThread(thread);
  thread.replaceChildren(...items.map((item) => createItem(item, onChange)));
  // Un message corrigé ou supprimé ne fait pas perdre sa place.
  const latestId = last(items).id;
  const isNew = !thread.dataset.ids?.split(",").includes(latestId);
  thread.dataset.ids = items.map(({ id }) => id).join();
  if (isNew) last(thread.children).scrollIntoView({ block: "end" });
}

function showNote(thread, text) {
  const { content, refs } = render("note");
  refs.note.textContent = text;
  thread.replaceChildren(content);
}

function createItem(item, onChange) {
  const isMine = item.from_user === getMyId();
  const { content, refs } = render(item.isShare ? "share" : "message");
  refs.bubble.classList.toggle("is-mine", isMine);
  refs.date.textContent = formatDate(item.created_at);
  if (item.isShare) fillShare(refs, item, isMine);
  else {
    fillMessage(refs, item, isMine);
    fillReaction(refs, item, { isMine, onChange });
  }
  fillTopic(refs.topic, getTopic(item));
  return content;
}

function fillMessage({ body, edited, menu }, message, isMine) {
  const { text } = readTopic(message.body);
  body.textContent = text;
  body.classList.toggle("is-only-smileys", hasOnlySmileys(text));
  if (!message.edited_at) edited.remove();
  if (!isMine) {
    menu.remove();
    return;
  }
  menu.addEventListener("click", () => {
    menu.dispatchEvent(new CustomEvent(MENU_EVENT, { bubbles: true, detail: message }));
  });
}

/** Étiquette du morceau : la toucher montre seulement ce qu'on s'est dit dessus. */
function fillTopic(button, topic) {
  if (!topic || getConversation()?.topic) {
    button.remove();
    return;
  }
  button.textContent = showTopic(topic);
  button.addEventListener("click", () => chooseTopic(topic));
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
