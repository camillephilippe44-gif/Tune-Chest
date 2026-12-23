/** Fenêtre « choisir un musicien » : écrire à un ami, ajouter un administrateur. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { createAvatar } from "../../shared/avatar/avatar.js";
import { getFullName, getMyId, normalizeTitle } from "../../shared/legacy.js";
import { loadProfiles } from "../../shared/legacy-messages.js";
import { areFriendsLoaded, canSeeCatalogue, loadFriends } from "../../shared/legacy-musicians.js";
import { fetchMusicians } from "./store.js";
import { createNote, render } from "./templates.js";

const AVATAR_SIZE = 34;
const NO_FRIEND =
  "Tu n’as pas encore d’amis. Va dans Communauté → Musiciens et touche « ＋ Ami » à côté d’un " +
  "musicien : dès qu’il accepte, vous pouvez vous écrire.";

/**
 * `choices` : musiciens proposés, ou `null` pour tous. `onlyFriends` : seulement mes amis.
 * `onChoice({ user_id, pseudo })`.
 */
export async function pickMusician(title, onChoice, choices = null, onlyFriends = false) {
  const { dialog, ...refs } = render("musician-picker").refs;
  refs.title.textContent = title;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  let musicians = [];
  const draw = () => {
    const query = normalizeTitle(refs.search.value);
    const found = musicians.filter((musician) => getSearchText(musician).includes(query));
    refs.results.replaceChildren(
      createResults(found, musicians.length, (musician) => {
        close();
        onChoice(musician);
      }),
    );
  };

  try {
    musicians = await loadChoices(choices, onlyFriends);
  } catch (error) {
    console.warn("Musiciens non chargés", error);
  }
  if (onlyFriends && areFriendsLoaded() && !musicians.length) {
    refs.results.replaceChildren(createNote(NO_FRIEND));
    return;
  }
  refs.search.addEventListener("input", draw);
  draw();
}

async function loadChoices(choices, onlyFriends) {
  const everyone =
    choices || (await fetchMusicians()).filter(({ user_id: id }) => id !== getMyId());
  if (onlyFriends) await loadFriends();
  const allowed = everyone.filter(({ user_id: id }) => !onlyFriends || canSeeCatalogue(id));
  await loadProfiles(allowed.map(({ user_id: id }) => id));
  return allowed.sort((a, b) => String(a.pseudo).localeCompare(String(b.pseudo)));
}

const getSearchText = ({ user_id: userId, pseudo }) =>
  normalizeTitle(`${pseudo || ""} ${getFullName(userId)}`);

function createResults(found, totalCount, onChoice) {
  if (!found.length) {
    return createNote(totalCount ? "Aucun musicien ne correspond." : "Aucun musicien à proposer.");
  }
  const { list } = render("picker-list").refs;
  list.append(...found.map((musician) => createRow(musician, onChoice)));
  return list;
}

function createRow(musician, onChoice) {
  const { row, ...refs } = render("picked-musician").refs;
  const { user_id: userId, pseudo } = musician;
  refs.avatar.replaceWith(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.pseudo.textContent = pseudo;
  setTextOrRemove(refs.fullName, getFullName(userId));
  row.addEventListener("click", () => onChoice(musician));
  return row;
}
