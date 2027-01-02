/** Ajouter un musicien au groupe : mes amis d'abord, puis tous ceux de ReelMate, ou juste un nom. */
import { describeError, isSignedIn, notify, toast } from "../../../bridges/common.js";
import { listFriends } from "../../../bridges/musicians.js";
import { searchMusicians } from "../../../bridges/sharing.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { render } from "../templates.js";
import { addName, inviteMusician } from "./accounts.js";

const SEARCH_DELAY_MS = 350;
const MIN_QUERY_LENGTH = 2;
const MAX_FOUND = 8;

/** `read` : le répertoire du groupe ; `listEntries` : ceux qui y sont ; `refresh` : les redessine. */
export function mountInvitation({ search, found }, { read, listEntries, refresh }) {
  let query = "";
  let timer;
  let friends = null;
  search.addEventListener("focus", showFriends);
  search.addEventListener("input", () => {
    clearTimeout(timer);
    query = search.value.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      showFriends();
      return;
    }
    draw([]);
    if (isSignedIn()) timer = setTimeout(() => lookFor(query), SEARCH_DELAY_MS);
  });

  async function showFriends() {
    if (!isSignedIn()) return;
    friends ??= await listFriends().catch(() => null);
    if (query.length < MIN_QUERY_LENGTH) draw(friends || []);
  }

  async function lookFor(wanted) {
    try {
      const musicians = await searchMusicians(wanted);
      if (wanted === query) draw(sortFriendsFirst(musicians));
    } catch (error) {
      console.warn("Recherche impossible", error);
    }
  }

  function sortFriendsFirst(musicians) {
    const isFriend = ({ user_id: userId }) =>
      (friends || []).some((friend) => friend.user_id === userId);
    return [...musicians.filter(isFriend), ...musicians.filter((one) => !isFriend(one))];
  }

  function draw(musicians) {
    const present = new Set(listEntries().map(({ account }) => account?.userId));
    const absent = musicians.filter(({ user_id: userId }) => !present.has(userId));
    const choices = absent.slice(0, MAX_FOUND).map((musician) => {
      const fullName = [musician.prenom, musician.nom].filter(Boolean).join(" ");
      const details = fullName ? musician.pseudo : "";
      return createChoice(fullName || musician.pseudo, details, () => invite(musician));
    });
    if (query.length >= MIN_QUERY_LENGTH) {
      const name = query;
      choices.push(
        createChoice(name, "sans compte ReelMate", () => {
          addName(read(), name);
          finish();
        }),
      );
    }
    found.replaceChildren(...choices);
  }

  async function invite(musician) {
    try {
      if (!(await inviteMusician(read(), musician))) return;
      toast("👥 Invitation envoyée", musician.prenom || musician.pseudo);
    } catch (error) {
      const isKnown = /duplicate|23505/.test(`${error.message}${error.code}`);
      notify(isKnown ? "Déjà membre ou déjà invité(e)." : describeError(error));
    }
    finish();
  }

  function finish() {
    search.value = "";
    query = "";
    found.replaceChildren();
    refresh();
  }
}

function createChoice(name, details, onChoose) {
  const { add, ...refs } = render("musician-found").refs;
  refs.name.textContent = name;
  setTextOrRemove(refs.details, details);
  add.addEventListener("click", () => {
    add.disabled = true;
    onChoose();
  });
  return add;
}
