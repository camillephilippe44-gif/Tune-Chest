/** En haut de l'onglet Suites : les miennes, puis un bouton par musicien suivi. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import { getActiveTab, goToTab, isSignedIn } from "../../../bridges/common.js";
import { chooseFriend, loadProfiles } from "../../../bridges/messages.js";
import { render } from "../templates.js";
import { chooseShown, getShown, listSubscriptions, subscribe } from "./store.js";

const AVATAR_SIZE = 26;

/** Rend un élément vide sans compte : on ne voit alors les suites de personne. */
export function createSubscriptionBar() {
  const { bar, own, add, addLabel } = render("subscription-bar").refs;
  if (!isSignedIn()) return document.createDocumentFragment();
  const subscriptions = listSubscriptions();
  const shown = getActiveTab() === "subs" ? getShown() : null;
  mark(own, !shown);
  own.addEventListener("click", () => goToTab("sets"));
  add.before(...subscriptions.map((musician) => createChoice(musician, musician === shown)));
  if (subscriptions.length) addLabel.remove();
  add.addEventListener("click", () => {
    chooseFriend("S’abonner aux suites de…", (musician) => {
      subscribe(musician);
      showSetsOf(musician.user_id);
    });
  });
  return bar;
}

export function showSetsOf(userId) {
  chooseShown(userId);
  goToTab("subs");
}

function createChoice({ id, name }, isShown) {
  const { choice, avatar, pseudo } = render("subscription-choice").refs;
  const drawAvatar = () => createAvatar(id, name, AVATAR_SIZE);
  let current = drawAvatar();
  avatar.replaceWith(current);
  pseudo.textContent = name;
  mark(choice, isShown);
  choice.addEventListener("click", () => showSetsOf(id));
  // La photo arrive après.
  Promise.resolve(loadProfiles([id])).then(() => {
    const next = drawAvatar();
    current.replaceWith(next);
    current = next;
  }, console.warn);
  return choice;
}

function mark(button, isShown) {
  button.classList.toggle("on", isShown);
  button.setAttribute("aria-pressed", isShown);
}
