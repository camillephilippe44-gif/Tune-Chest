/** Répondre à un retour, sous le retour. La personne reçoit la réponse dans ses messages. */
import { describeError, getMyId, toast } from "../../bridges/common.js";
import { sendFeedbackReply } from "../../bridges/messages.js";
import { getAuthor } from "./feedback-format.js";
import { render } from "./templates.js";

/** `replies` : `[{ isMine, text, date }]` ; `onSent` est appelée quand la réponse est partie. */
export function createReplies(feedback, replies, onSent) {
  const { content, refs } = render("feedback-replies");
  refs.replies.append(...replies.map((reply) => createReply(reply, getAuthor(feedback))));
  const userId = feedback.user_id;
  refs.noAccount.hidden = Boolean(userId);
  refs.open.hidden = !userId || userId === getMyId();
  const setOpen = (isOpen) => {
    refs.form.hidden = !isOpen;
    refs.open.hidden = isOpen;
    if (isOpen) refs.text.focus();
  };
  refs.open.addEventListener("click", () => setOpen(true));
  refs.cancel.addEventListener("click", () => setOpen(false));
  refs.send.addEventListener("click", () => send(refs, feedback, onSent));
  return content;
}

function createReply({ isMine, text, date }, author) {
  const { content, refs } = render("feedback-reply");
  refs.reply.classList.toggle("is-mine", isMine);
  refs.author.textContent = isMine ? "Toi" : author;
  refs.date.textContent = new Date(date).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  refs.text.textContent = text;
  return content;
}

async function send({ text: field, send: button, message }, feedback, onSent) {
  const text = field.value.trim();
  if (!text) return;
  button.disabled = true;
  message.textContent = "";
  try {
    await sendFeedbackReply(feedback, text);
  } catch (error) {
    // Le texte reste dans le champ, pour réessayer.
    button.disabled = false;
    message.textContent = describeError(error);
    return;
  }
  toast("Réponse envoyée", getAuthor(feedback));
  onSent({ isMine: true, text, date: new Date().toISOString() });
}
