/** Liste des conversations, avec les demandes d'amis et les partages reçus. */
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { createAvatar } from "../../shared/avatar/avatar.js";
import {
  describeError,
  formatTimeAgo,
  getActiveTab,
  getFullName,
  getMyId,
  getSpace,
  isSignedIn,
  showScreen,
} from "../../shared/legacy.js";
import {
  chooseFriend,
  getConversation,
  loadProfiles,
  loadSpaceMembers,
  mountReceivedShares,
  showFriendRequests,
} from "../../shared/legacy-messages.js";
import { groupByMusician } from "./grouping.js";
import { fetchBlockedIds, fetchLatestMessages, fetchPseudos } from "./store.js";
import { render } from "./templates.js";

const AVATAR_SIZE = 34;
export async function showConversations(openConversation) {
  const { content, refs } = render("messages");
  const signedIn = isSignedIn();
  keepSpaceNote(refs, getSpace());
  refs[signedIn ? "signedOut" : "signedIn"].remove();
  refs.write.addEventListener("click", () => {
    chooseFriend("✉️ Écrire à…", (friend) => openConversation(friend.user_id, friend.pseudo));
  });
  showScreen(content);
  if (signedIn) showFriendRequests(refs.friendRequests);
  mountReceivedShares(refs.received);
  const title = refs.received.querySelector(".card b");
  if (title) title.textContent = "📥 Morceaux reçus et invitations";
  if (signedIn) await fillList(refs.list, openConversation);
}

/** Chaque espace ne montre que ses musiciens ; l'espace Session montre tout. */
function keepSpaceNote({ bandNote, teachingNote }, space) {
  if (space !== "b") bandNote.remove();
  if (space !== "e") teachingNote.remove();
}

async function fillList(list, openConversation) {
  let conversations;
  try {
    conversations = await loadConversations();
  } catch (error) {
    if (list.isConnected) list.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (!list.isConnected || getActiveTab() !== "inb" || getConversation()) return;
  if (!conversations.length) {
    list.replaceChildren(createNote("Aucune conversation pour l’instant."));
    return;
  }
  const rows = conversations.map((conversation) => createRow(conversation, openConversation));
  list.replaceChildren(...rows);
}

async function loadConversations() {
  const [messages, blockedIds] = await Promise.all([fetchLatestMessages(), fetchBlockedIds()]);
  let conversations = groupByMusician(messages, getMyId(), blockedIds);
  await addMissingPseudos(conversations);
  const space = getSpace();
  if (space !== "s") {
    const members = await loadSpaceMembers(space);
    conversations = conversations.filter(({ userId }) => members.has(userId));
  }
  await loadProfiles(conversations.map(({ userId }) => userId));
  return conversations;
}

/** Un musicien qui n'a jamais répondu n'a pas son pseudo dans les messages. */
async function addMissingPseudos(conversations) {
  const unnamed = conversations.filter(({ pseudo }) => !pseudo);
  if (!unnamed.length) return;
  try {
    const members = await fetchPseudos(unnamed.map(({ userId }) => userId));
    const pseudos = new Map(members.map((member) => [member.user_id, member.pseudo]));
    for (const conversation of unnamed) conversation.pseudo = pseudos.get(conversation.userId);
  } catch (error) {
    console.warn("Pseudos non chargés", error);
  }
}

function createRow({ userId, pseudo, latest, unread }, openConversation) {
  const { content, refs } = render("conversation");
  const fullName = getFullName(userId);
  const isMine = latest.from_user === getMyId();
  refs.avatar.replaceWith(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = pseudo || "?";
  setTextOrRemove(refs.fullName, fullName && ` · ${fullName}`);
  setTextOrRemove(refs.unread, unread);
  refs.date.textContent = formatTimeAgo(latest.created_at);
  refs.latest.textContent = `${isMine ? "Toi : " : ""}${latest.body}`;
  if (unread) setCssVariables(refs.row, { "--rc": "var(--ac)" });
  refs.row.addEventListener("click", () => openConversation(userId, pseudo));
  return content;
}

function createNote(text) {
  const { content, refs } = render("note");
  refs.note.textContent = text;
  return content;
}
