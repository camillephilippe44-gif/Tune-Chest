/** Morceaux reçus et invitations à travailler à plusieurs, sous la liste des conversations. */
import { setTextOrRemove } from "../../../shared/dom.js";
import {
  confirmAction,
  describeError,
  isSignedIn,
  notify,
  openAccount,
} from "../../../bridges/common.js";
import { createGuestConcerts } from "../../../bridges/guest-concerts.js";
import { getKnownPseudo } from "../../../bridges/account.js";
import {
  describeInvitation,
  describeMusician,
  importReceivedCatalogue,
  importText,
  joinSharing,
  listInvitations,
  refuseInvitation,
} from "../../../bridges/messages.js";
import { openConversation } from "../../../bridges/musicians.js";
import { getCurrentProfile } from "../../../bridges/profiles.js";
import { checkInbox, getReceivedShares } from "../inbox.js";
import { deleteShare, fetchSharePayload } from "../store.js";
import { render } from "../templates.js";
import { getTopic } from "../topics.js";

export function createReceived() {
  const { content, refs } = render("received");
  refs.guestConcerts.replaceWith(createGuestConcerts({ onlyInvited: true }));
  refs.paste.addEventListener("click", pasteLink);
  drawReceived(refs.list);
  return content;
}

async function pasteLink() {
  let text;
  try {
    text = await navigator.clipboard.readText();
  } catch {
    notify("Autorise le collage pour importer le lien.");
    return;
  }
  await importText(text);
}

async function drawReceived(list) {
  const redraw = async () => {
    await checkInbox();
    await drawReceived(list);
  };
  if (!isSignedIn()) {
    const { content, refs } = render("received-signed-out");
    refs.signIn.addEventListener("click", openAccount);
    list.replaceChildren(content);
    return;
  }
  const [invitations] = await Promise.all([listInvitations(), checkInbox()]);
  const shares = getReceivedShares();
  const items = invitations.map((invitation) => createInvitation(invitation, redraw));
  if (shares.length)
    items.push(createIntro(), ...shares.map((share) => createShare(share, redraw)));
  list.replaceChildren(...(items.length ? items : [createEmptyNote()]));
}

function createIntro() {
  const { content, refs } = render("received-intro");
  const profileName = getCurrentProfile()?.name || "Moi";
  refs.note.textContent =
    `Les morceaux sont ajoutés au profil actuel (${profileName}). ` +
    "Ceux que tu as déjà ne sont pas dupliqués.";
  return content;
}

function createEmptyNote() {
  const { content, refs } = render("note");
  const pseudo = getKnownPseudo();
  refs.note.textContent =
    "Rien de reçu pour l’instant. Pour qu’on t’envoie des morceaux, donne ton pseudo" +
    `${pseudo ? ` (« ${pseudo} »)` : ""} aux autres musiciens.`;
  return content;
}

function createInvitation(invitation, redraw) {
  const { content, refs } = render("received-invitation");
  const { invited_by: inviter, shared_docs: document } = invitation;
  refs.title.textContent = `👥 Invitation : ${document?.title || "setlist"}`;
  const invites = `${inviter || "?"} t’invite à travailler avec lui/elle sur`;
  refs.summary.textContent = `${invites} ${describeInvitation(invitation)}.`;
  refs.join.addEventListener("click", () => joinSharing(invitation, redraw));
  refs.refuse.addEventListener("click", async () => {
    if (!(await confirmAction("Refuser cette invitation ?"))) return;
    try {
      await refuseInvitation(invitation);
    } catch (error) {
      notify(describeError(error));
    }
    await redraw();
  });
  return content;
}

function createShare(share, redraw) {
  const { content, refs } = render("received-share");
  refs.label.textContent = share.label || "Morceaux";
  refs.sender.textContent = share.from_pseudo || "?";
  refs.details.textContent = ` · ${describeShare(share)}`;
  setTextOrRemove(refs.message, share.msg && `« ${share.msg} »`);
  refs.add.addEventListener("click", () => tryTo(() => addShare(share), redraw));
  refs.reply.addEventListener("click", () =>
    openConversation(share.from_user, share.from_pseudo, getTopic({ ...share, isShare: true })),
  );
  refs.ignore.addEventListener("click", async () => {
    const sharing = `« ${share.label || "ce partage"} » de ${share.from_pseudo || "?"}`;
    if (!(await confirmAction(`Ignorer ${sharing} ? Il sera supprimé.`))) return;
    await tryTo(() => deleteShare(share.id), redraw);
  });
  return content;
}

function describeShare({ created_at: date, nt: tuneCount, ns: setCount }) {
  const sentAt = new Date(date);
  const parts = [sentAt.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })];
  if (tuneCount) parts.push(`${tuneCount} morceau${tuneCount > 1 ? "x" : ""}`);
  if (setCount) parts.push(`${setCount} suite${setCount > 1 ? "s" : ""}`);
  return parts.join(" · ");
}

async function addShare({ id, from_user: userId, from_pseudo: pseudo }) {
  const payload = await fetchSharePayload(id);
  if (!Array.isArray(payload?.tunes)) {
    notify("Partage illisible.");
    return;
  }
  const from = describeMusician(userId, pseudo);
  // Annulé : l'envoi reste dans les messages.
  if (!(await importReceivedCatalogue({ ...payload, from }))) return;
  await deleteShare(id);
}

async function tryTo(action, onDone) {
  try {
    await action();
    await onDone();
  } catch (error) {
    notify(describeError(error));
  }
}
