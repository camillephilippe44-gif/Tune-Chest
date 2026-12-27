/** En haut de l'onglet Suites, toujours visible : mes suites, et la liste des abonnements. */
import { getActiveTab, goToTab, isSignedIn } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { createSubscriberAvatar } from "./avatar.js";
import { followFriend, openSubscriptionList } from "./list-dialog.js";
import { getShown, listSubscriptions } from "./store.js";

const AVATAR_SIZE = 26;

/** Rend un élément vide sans compte : on ne voit alors les suites de personne. */
export function createSubscriptionBar() {
  if (!isSignedIn()) return document.createDocumentFragment();
  const { bar, own, others, ...refs } = render("subscription-bar").refs;
  const { length: count } = listSubscriptions();
  const shown = getActiveTab() === "subs" ? getShown() : null;
  mark(own, !shown);
  mark(others, Boolean(shown));
  own.addEventListener("click", () => goToTab("sets"));
  others.addEventListener("click", () => (count ? openSubscriptionList() : followFriend()));
  if (shown) {
    refs.avatar.append(createSubscriberAvatar(shown, AVATAR_SIZE));
    refs.pseudo.textContent = shown.name;
  }
  const useless = [
    ...(shown ? [refs.title, refs.count] : [refs.avatar, refs.pseudo]),
    ...(count ? [refs.first] : [refs.title, refs.count, refs.arrow]),
  ];
  for (const element of useless) element.remove();
  refs.count.textContent = count;
  return bar;
}

function mark(button, isShown) {
  button.classList.toggle("on", isShown);
  button.setAttribute("aria-pressed", isShown);
}
