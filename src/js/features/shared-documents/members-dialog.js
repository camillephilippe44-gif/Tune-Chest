/** Fenêtre des membres d'un partage : inviter, retirer, arrêter le partage ou le quitter. */
import { getMusicianFirstName, loadNamesOf } from "../../bridges/band-names.js";
import { detach } from "../../bridges/sharing.js";
import { createAvatar } from "../../shared/avatar/avatar.js";
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import {
  confirmAction,
  describeError,
  getMyId,
  notify,
  saveData,
  toast,
} from "../../bridges/common.js";
import { BAND, getKind, getWords } from "./kinds.js";
import { filterMusicians, splitQuery } from "./musician-search.js";
import { ADMIN, canInvite, canRemove, findRole, OWNER } from "./roles.js";
import {
  deleteDocument,
  fetchMembers,
  inviteMember,
  removeMember,
  searchMusicians,
  setAdmin,
} from "./server.js";
import { render } from "./templates.js";

const SEARCH_DELAY_MS = 350;
const MIN_QUERY_LENGTH = 2;
const MAX_FOUND = 10;
const AVATAR_SIZE = 36;

/** `onClose` est appelée à la fermeture : le partage a pu changer ou s'arrêter. */
export function openMembers(shared, onClose) {
  document.querySelector(".sharing-members")?.remove();
  const { refs } = render("members");
  refs.title.textContent = shared.name;
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  drawMembers(refs.content, shared, close);
}

async function drawMembers(container, shared, close) {
  const { id } = shared.sh;
  const redraw = () => drawMembers(container, shared, close);
  let members;
  try {
    members = await fetchMembers(id);
  } catch (error) {
    const { content, refs } = render("error");
    refs.text.textContent = describeError(error);
    container.replaceChildren(content);
    return;
  }
  if (getKind(shared) === BAND) await loadNamesOf(members.map(({ user_id: userId }) => userId));
  const myRole = findRole(members, getMyId());
  const isOwner = myRole === OWNER;
  shared.sh.own = isOwner;

  const { content, refs } = render("member-list");
  refs.intro.textContent =
    `Tous les membres peuvent modifier ${getWords(shared).the} ; ` +
    "les changements arrivent chez chacun en quelques secondes." +
    (canInvite(myRole) ? " Tu peux inviter et retirer des musiciens." : "");
  refs.members.append(...members.map((member) => createMember(member, { shared, myRole, redraw })));
  const stopSharing = () => {
    detach(shared);
    saveData();
    close();
  };
  if (canInvite(myRole)) mountSearch(refs, { id, members, redraw });
  else refs.invite.replaceChildren(createCreatorNotice(shared, members));
  if (isOwner) {
    refs.leave.remove();
    refs.stop.addEventListener("click", () => askToStop(id, stopSharing));
  } else {
    refs.stop.remove();
    refs.leave.addEventListener("click", () => askToLeave(id, stopSharing));
  }
  container.replaceChildren(content);
}

/** Dans un groupe, chacun est nommé par son prénom. */
const nameMember = (shared, pseudo) =>
  (getKind(shared) === BAND ? getMusicianFirstName(pseudo) : pseudo) || "?";

/** Sans être le créateur, on ne peut pas inviter : la fenêtre dit qui le peut. */
function createCreatorNotice(shared, members) {
  const { content, refs } = render("creator-only");
  const { pseudo } = members.find(({ role }) => role === OWNER) || {};
  refs.creator.textContent = nameMember(shared, pseudo);
  if (getKind(shared) !== BAND) refs.askForRole.remove();
  return content;
}

function createMember({ user_id: userId, pseudo, role, status }, { shared, myRole, redraw }) {
  const { id } = shared.sh;
  const { content, refs } = render("member");
  const isMe = userId === getMyId();
  refs.photo.replaceWith(createAvatar(userId, nameMember(shared, pseudo), AVATAR_SIZE));
  if (role !== OWNER) refs.owner.remove();
  if (role !== ADMIN) refs.admin.remove();
  refs.name.textContent = nameMember(shared, pseudo);
  if (!isMe) refs.me.remove();
  if (status !== "invited") refs.invited.remove();
  if (isMe || !canRemove(myRole, role)) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer ce musicien ?"))) return;
    await tryTo(() => removeMember(id, userId));
    redraw();
  });
  const canChangeRole = getKind(shared) === BAND && myRole === OWNER && !isMe;
  if (!canChangeRole || status === "invited") refs.changeRole.remove();
  refs.changeRole.textContent = role === ADMIN ? "Redevient membre" : "Nommer admin";
  refs.changeRole.addEventListener("click", async () => {
    if (await changeRole(id, userId, role !== ADMIN)) redraw();
  });
  return content;
}

async function changeRole(id, userId, isAdmin) {
  const question = "Nommer ce musicien administrateur ? Il pourra inviter et retirer des membres.";
  if (isAdmin && !(await confirmAction(question))) return false;
  try {
    await setAdmin(id, userId, isAdmin);
    return true;
  } catch (error) {
    const isMissing = /PGRST202|tc_doc_set_admin/.test(`${error.message}${error.code}`);
    notify(isMissing ? "Les administrateurs ne sont pas encore ouverts." : describeError(error));
    return false;
  }
}

async function askToStop(id, onDone) {
  const question = "Arrêter le partage ? Chaque membre garde sa copie personnelle.";
  if (!(await confirmAction(question))) return;
  if (await tryTo(() => deleteDocument(id))) onDone();
}

async function askToLeave(id, onDone) {
  const question =
    "Quitter ce partage ? Tu gardes ta copie personnelle, qui ne sera plus synchronisée.";
  if (!(await confirmAction(question))) return;
  if (await tryTo(() => removeMember(id, getMyId()))) onDone();
}

function mountSearch({ search, found }, { id, members, redraw }) {
  let timer;
  search.addEventListener("input", () => {
    clearTimeout(timer);
    const query = search.value.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      found.replaceChildren();
      return;
    }
    timer = setTimeout(() => showFound(query), SEARCH_DELAY_MS);
  });

  async function showFound(query) {
    const words = splitQuery(query);
    if (!words.length) return;
    try {
      const musicians = await searchMusicians(words[0]);
      const matching = filterMusicians(musicians, words, members).slice(0, MAX_FOUND);
      const buttons = matching.map((musician) => createFoundMusician(musician, invite));
      found.replaceChildren(...(buttons.length ? buttons : [render("nobody").content]));
    } catch (error) {
      console.warn("Recherche impossible", error);
    }
  }

  async function invite({ user_id: userId, pseudo, prenom }) {
    try {
      await inviteMember(id, userId);
      toast("👥 Invitation envoyée", prenom || pseudo);
    } catch (error) {
      const isKnown = /duplicate|23505/.test(`${error.message}${error.code}`);
      notify(isKnown ? "Déjà membre ou déjà invité(e)." : describeError(error));
    }
    redraw();
  }
}

function createFoundMusician(musician, onChoice) {
  const { content, refs } = render("found");
  const fullName = [musician.prenom, musician.nom].filter(Boolean).join(" ");
  refs.name.textContent = fullName || musician.pseudo;
  setTextOrRemove(refs.pseudo, fullName && ` · ${musician.pseudo}`);
  refs.add.addEventListener("click", () => onChoice(musician));
  return content;
}

/** Rend `true` si l'action a réussi ; sinon, dit pourquoi à la personne. */
async function tryTo(action) {
  try {
    await action();
    return true;
  } catch (error) {
    notify(describeError(error));
    return false;
  }
}
