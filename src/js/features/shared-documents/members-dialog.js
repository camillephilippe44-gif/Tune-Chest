/** Fenêtre des membres d'un partage : inviter, retirer, arrêter le partage ou le quitter. */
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
import {
  deleteDocument,
  fetchMembers,
  inviteMember,
  removeMember,
  searchMusicians,
} from "./server.js";
import { render } from "./templates.js";

const SEARCH_DELAY_MS = 350;
const MIN_QUERY_LENGTH = 2;
const MAX_FOUND = 10;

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
  const isOwner = members.some(
    ({ user_id: userId, role }) => userId === getMyId() && role === "owner",
  );
  shared.sh.own = isOwner;

  const { content, refs } = render("member-list");
  refs.intro.textContent =
    `Tous les membres peuvent modifier ${getWords(shared).the} ; ` +
    "les changements arrivent chez chacun en quelques secondes." +
    (isOwner ? " Toi seul(e), créateur, gères les membres." : "");
  refs.members.append(...members.map((member) => createMember(member, { id, isOwner, redraw })));
  const stopSharing = () => {
    delete shared.sh;
    delete shared.shb;
    saveData();
    close();
  };
  if (isOwner) {
    refs.leave.remove();
    mountSearch(refs, { id, members, redraw });
    refs.stop.addEventListener("click", () => askToStop(id, stopSharing));
  } else {
    refs.invite.replaceChildren(createCreatorNotice(shared, members));
    refs.stop.remove();
    refs.leave.addEventListener("click", () => askToLeave(id, stopSharing));
  }
  container.replaceChildren(content);
}

/** Sans être le créateur, on ne peut pas inviter : la fenêtre dit qui le peut. */
function createCreatorNotice(shared, members) {
  const { content, refs } = render("creator-only");
  refs.creator.textContent = members.find(({ role }) => role === "owner")?.pseudo || "?";
  if (getKind(shared) !== BAND) refs.ownCopy.remove();
  return content;
}

function createMember({ user_id: userId, pseudo, role, status }, { id, isOwner, redraw }) {
  const { content, refs } = render("member");
  const isMe = userId === getMyId();
  if (role === "owner") refs.role.textContent = "👑";
  refs.name.textContent = pseudo || "?";
  if (!isMe) refs.me.remove();
  if (status !== "invited") refs.invited.remove();
  if (!isOwner || isMe) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer ce musicien ?"))) return;
    await tryTo(() => removeMember(id, userId));
    redraw();
  });
  return content;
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

  async function invite({ user_id: userId, pseudo }) {
    try {
      await inviteMember(id, userId);
      toast("👥 Invitation envoyée", pseudo);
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
  refs.pseudo.textContent = musician.pseudo;
  setTextOrRemove(refs.fullName, fullName && ` · ${fullName}`);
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
