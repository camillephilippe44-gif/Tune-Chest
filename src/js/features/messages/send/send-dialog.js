/** Fenêtre « Envoyer à un musicien » : morceaux, suites, chansons. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import {
  describeError,
  getFullName,
  getMyId,
  isSignedIn,
  normalizeTitle,
  notify,
  openAccount,
  toast,
} from "../../../bridges/common.js";
import { loadPseudo } from "../../../bridges/account.js";
import { loadProfiles, sendMessageToFriend } from "../../../bridges/messages.js";
import { canSeeCatalogue, loadFriends } from "../../../bridges/musicians.js";
import { fetchMusicians, sendShare } from "../store.js";
import { render } from "../templates.js";
import { writeTopic } from "../topics.js";

const AVATAR_SIZE = 32;

/** `content` : `{ tunes, sets… }` ; `label` : son nom, montré à la personne qui le reçoit. */
export async function openSendDialog(content, label, onSent = () => {}) {
  if (!(await canSend())) return;
  document.querySelector(".send-dialog")?.remove();
  const { refs } = render("send");
  const close = openDialog(refs.dialog);
  const state = { musicians: null, chosen: null };
  refs.title.textContent = `👤 Envoyer « ${label} »`;
  refs.close.addEventListener("click", close);

  const redraw = () => {
    refs.send.disabled = !state.chosen;
    refs.send.textContent = state.chosen ? `📤 Envoyer à ${state.chosen.pseudo}` : "📤 Envoyer";
    drawMusicians(refs, state, redraw);
  };
  refs.search.addEventListener("input", redraw);
  refs.send.addEventListener("click", async () => {
    refs.send.disabled = true;
    refs.status.textContent = "Envoi…";
    try {
      const message = refs.message.value.trim();
      await sendShare(state.chosen.user_id, { content, label, message });
      // Gardé dans la conversation, même quand le morceau est ajouté : on peut y répondre.
      if (message) sendMessageToFriend(state.chosen.user_id, writeTopic(label, message));
      close();
      onSent();
      toast(`📤 Envoyé à ${state.chosen.pseudo}`, label);
    } catch (error) {
      refs.send.disabled = false;
      refs.status.textContent = describeError(error);
    }
  });

  redraw();
  try {
    state.musicians = await loadMusicians();
  } catch (error) {
    state.musicians = [];
    refs.status.textContent = describeError(error);
  }
  redraw();
}

async function canSend() {
  if (!isSignedIn()) notify("Pour envoyer à un utilisateur, connecte-toi d’abord.");
  else if (await loadPseudo()) return true;
  else notify("Choisis d’abord ton pseudo, pour que la personne sache qui lui envoie.");
  openAccount();
  return false;
}

/** Musiciens dont on peut voir le catalogue. */
async function loadMusicians() {
  const [musicians] = await Promise.all([fetchMusicians(), loadFriends()]);
  const reachable = musicians.filter(
    ({ user_id: userId }) => userId !== getMyId() && canSeeCatalogue(userId),
  );
  await loadProfiles(reachable.map(({ user_id: userId }) => userId));
  return reachable;
}

function drawMusicians({ search, found }, state, redraw) {
  if (!state.musicians) {
    found.replaceChildren(createNote("Chargement des musiciens…"));
    return;
  }
  const words = normalizeTitle(search.value);
  const matching = state.musicians.filter(({ user_id: userId, pseudo }) =>
    normalizeTitle(`${pseudo} ${getFullName(userId)}`).includes(words),
  );
  if (!matching.length) {
    found.replaceChildren(createNote("Aucun musicien avec ce pseudo."));
    return;
  }
  const { content, refs } = render("send-list");
  const choose = (musician) => {
    state.chosen = musician;
    const { scrollTop } = refs.list;
    redraw();
    found.firstElementChild.scrollTop = scrollTop;
  };
  refs.list.append(
    ...matching.map((musician) => createMusician(musician, musician === state.chosen, choose)),
  );
  found.replaceChildren(content);
}

function createMusician(musician, isChosen, onChoice) {
  const { content, refs } = render("send-musician");
  const fullName = getFullName(musician.user_id);
  refs.row.classList.toggle("is-chosen", isChosen);
  refs.avatar.replaceWith(createAvatar(musician.user_id, musician.pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = musician.pseudo;
  setTextOrRemove(refs.fullName, fullName && ` · ${fullName}`);
  if (!isChosen) refs.check.remove();
  refs.row.addEventListener("click", () => onChoice(musician));
  return content;
}

function createNote(text) {
  const { content, refs } = render("note");
  refs.note.textContent = text;
  return content;
}
