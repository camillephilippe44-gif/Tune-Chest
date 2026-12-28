/** Discussion d'une session, et annonces des administrateurs. */
import {
  confirmAction,
  describeError,
  getLocale,
  getMyId,
  notify,
} from "../../../bridges/common.js";
import { hasPseudo } from "../join.js";
import { findNextDate, isActiveAnnouncement, toDayCode } from "../schedule.js";
import { agenda } from "../state.js";
import { deletePost, fetchPosts, sendPost } from "../store.js";
import { createNote, render } from "../templates.js";
import { fillPostReactions } from "./post-reactions.js";

/** `announcements` : zone en haut de la page ; `discussion` : zone en bas. */
export async function showDiscussion(session, { announcements, discussion }) {
  let posts;
  try {
    posts = await fetchPosts(session.id);
  } catch (error) {
    discussion.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (!discussion.isConnected) return;
  const refresh = () => showDiscussion(session, { announcements, discussion });
  const active = posts.filter((post) => isActiveAnnouncement(post)).reverse();
  const messages = posts.filter((post) => !isActiveAnnouncement(post));
  announcements.replaceChildren(
    ...active.map((post) => createAnnouncement(post, session, refresh)),
  );
  const { content, refs } = render("discussion");
  const bubbles = messages.map((post) => createMessage(post, session, refresh));
  if (bubbles.length) refs.messages.replaceChildren(...bubbles);
  fillWriter(refs, session, refresh);
  discussion.replaceChildren(content);
}

const formatMoment = (date) =>
  new Date(date).toLocaleString(getLocale(), { dateStyle: "short", timeStyle: "short" });

function createAnnouncement(post, session, refresh) {
  const { card, ...refs } = render("announcement").refs;
  refs.text.textContent = post.body;
  refs.pseudo.textContent = post.pseudo || "";
  refs.date.textContent = formatMoment(post.created_at);
  if (post.until) {
    const lastDay = new Date(`${post.until}T12:00:00`).toLocaleDateString(getLocale());
    refs.until.textContent = ` · jusqu’au ${lastDay}`;
  }
  fillDeleteButton(refs.delete, post, session, refresh);
  fillPostReactions(refs, post);
  return card;
}

function createMessage(post, session, refresh) {
  const { bubble, ...refs } = render("discussion-message").refs;
  const isMine = post.user_id === getMyId();
  bubble.classList.toggle("is-mine", isMine);
  if (isMine) refs.author.remove();
  refs.pseudo.textContent = post.pseudo || "?";
  if (post.user_id !== session.created_by) refs.creator.remove();
  refs.text.textContent = post.body;
  refs.date.textContent = formatMoment(post.created_at);
  if (!post.announce) refs.oldAnnouncement.remove();
  fillDeleteButton(refs.delete, post, session, refresh);
  fillPostReactions(refs, post);
  return bubble;
}

function fillDeleteButton(button, post, session, refresh) {
  if (post.user_id !== getMyId() && !session.isAdmin) {
    button.remove();
    return;
  }
  button.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer ce message ?"))) return;
    try {
      await deletePost(post.id);
      agenda.announcements = null;
      refresh();
    } catch (error) {
      notify(describeError(error));
    }
  });
}

function fillWriter(refs, session, refresh) {
  const { text, announce, untilRow, until, send } = refs;
  if (session.isAdmin) {
    text.placeholder = "Message ou annonce…";
    announce.addEventListener("change", () => {
      untilRow.hidden = !announce.checked;
      const nextDate = findNextDate(session);
      if (announce.checked && !until.value && nextDate) until.value = toDayCode(nextDate);
    });
  } else {
    refs.announceRow.remove();
    untilRow.remove();
  }
  send.addEventListener("click", async () => {
    const body = text.value.trim();
    if (!body || !(await hasPseudo())) return;
    const isAnnouncement = announce.checked;
    send.disabled = true;
    try {
      const lastDay = (isAnnouncement && until.value) || null;
      await sendPost(session.id, { body, isAnnouncement, until: lastDay });
    } catch (error) {
      send.disabled = false;
      notify(describeError(error));
      return;
    }
    if (isAnnouncement) agenda.announcements = null;
    refresh();
  });
}
