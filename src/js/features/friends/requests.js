/** Bloc « Demandes d'amis », en haut de l'onglet Messages. */
import { createAvatar } from "../../shared/avatar/avatar.js";
import { getFullName } from "../../bridges/common.js";
import { actOnFriend, getReceivedRequests, loadFriends } from "./store.js";
import { render } from "./templates.js";

export async function mountFriendRequests(container) {
  await loadFriends(true);
  showRequests(container);
}

function showRequests(container) {
  const requests = getReceivedRequests();
  if (!requests.length) {
    container.replaceChildren();
    return;
  }
  const { content, refs } = render("requests");
  refs.title.textContent = `🤝 Demandes d’amis (${requests.length})`;
  refs.requests.append(...requests.map((request) => createRequest(request, container)));
  container.replaceChildren(content);
}

function createRequest({ user_id: userId, pseudo }, container) {
  const { content, refs } = render("request");
  const fullName = getFullName(userId);
  refs.avatar.replaceWith(createAvatar(userId, pseudo, 36));
  refs.pseudo.textContent = pseudo || "?";
  if (fullName) refs.fullName.textContent = ` · ${fullName}`;
  else refs.fullName.remove();

  const answer = async (event, action) => {
    event.stopPropagation();
    event.currentTarget.disabled = true;
    await actOnFriend(userId, action, pseudo);
    showRequests(container);
  };
  refs.accept.addEventListener("click", (event) => answer(event, "acc"));
  refs.refuse.addEventListener("click", (event) => answer(event, "ref"));
  return content;
}
