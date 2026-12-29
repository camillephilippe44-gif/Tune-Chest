/** Première ouverture : créer un compte, se connecter, ou continuer sans compte. */
import { STORAGE } from "../../bridges/profiles.js";
import { isSignedIn, openAccount } from "../../bridges/common.js";
import { getCurrentApp, SESSION } from "../../shared/apps.js";
import { render } from "./templates.js";

/** Réponse donnée : `new`, `log`, `no`, ou `acct` si un compte était déjà connecté. */
const ANSWER_KEY = "tc_welcome";

/** Band et Teach ont leur page d'accès (features/access/). */
export function welcomeOnce() {
  if (getCurrentApp() !== SESSION) return;
  if (localStorage.getItem(ANSWER_KEY)) return;
  if (isSignedIn()) {
    localStorage.setItem(ANSWER_KEY, "acct");
    return;
  }
  const { refs } = render("welcome");
  const answer = (value) => {
    localStorage.setItem(ANSWER_KEY, value);
    refs.dialog.remove();
  };
  refs.create.addEventListener("click", () => {
    answer("new");
    openAccount();
  });
  refs.signIn.addEventListener("click", () => {
    answer("log");
    openAccount();
  });
  refs.later.addEventListener("click", () => {
    answer("no");
    postponeInvitation();
  });
  document.body.append(refs.dialog);
}

/** La même proposition, en haut de Mes morceaux, attendra elle aussi. */
function postponeInvitation() {
  localStorage.setItem(STORAGE.invitation, String(Date.now()));
  document.getElementById("invban")?.remove();
}
