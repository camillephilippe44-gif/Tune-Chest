/** Fenêtre « Abonnements » : recherche, derniers consultés, puis tous par ordre alphabétique. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import { openDialog, setTextOrRemove } from "../../../shared/dom.js";
import { getActiveTab, getFullName, goToTab, normalizeTitle } from "../../../bridges/common.js";
import { chooseFriend, loadProfiles } from "../../../bridges/messages.js";
import { createNote, render } from "../templates.js";
import { arrangeSubscriptions } from "./arrange.js";
import { chooseShown, getShown, listRecent, listSubscriptions, subscribe } from "./store.js";

const AVATAR_SIZE = 36;

export function openSubscriptionList() {
  const { dialog, search, add, results, close: closeButton } = render("subscription-list").refs;
  const close = openDialog(dialog);
  const choose = (id) => {
    close();
    showSetsOf(id);
  };
  const draw = () => results.replaceChildren(...createResults(search.value, choose));
  closeButton.addEventListener("click", close);
  search.addEventListener("input", draw);
  add.addEventListener("click", () => {
    close();
    followFriend();
  });
  draw();
  // Sur ordinateur, on peut taper tout de suite ; au téléphone, le clavier cacherait la liste.
  if (matchMedia("(hover: hover)").matches) search.focus();
  // Les photos et les noms arrivent après.
  Promise.resolve(loadProfiles(listSubscriptions().map(({ id }) => id))).then(draw, (error) =>
    console.warn("Photos", error),
  );
}

export function followFriend() {
  chooseFriend("S’abonner aux suites de…", (musician) => {
    subscribe(musician);
    showSetsOf(musician.user_id);
  });
}

export function showSetsOf(userId) {
  chooseShown(userId);
  goToTab("subs");
}

function createResults(text, choose) {
  const groups = arrangeSubscriptions(listSubscriptions(), {
    search: text,
    recentIds: listRecent(),
    normalize: normalizeTitle,
    getFullName,
  });
  if (!groups.length) return [createNote("Aucun abonnement ne correspond.")];
  const shownId = getActiveTab() === "subs" ? getShown()?.id : null;
  return groups.flatMap(({ title, musicians }) => {
    const rows = musicians.map((musician) => createRow(musician, musician.id === shownId, choose));
    if (!title) return rows;
    const { heading } = render("heading").refs;
    heading.textContent = title;
    return [heading, ...rows];
  });
}

function createRow({ id, name }, isShown, choose) {
  const { row, avatar, pseudo, fullName } = render("subscription-row").refs;
  avatar.replaceWith(createAvatar(id, name, AVATAR_SIZE));
  pseudo.textContent = name;
  setTextOrRemove(fullName, getFullName(id));
  row.classList.toggle("on", isShown);
  row.addEventListener("click", () => choose(id));
  return row;
}
