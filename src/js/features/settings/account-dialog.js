/** Fenêtre « Compte » : connexion, ou réglages du compte quand on est connecté. */
import { openDialog } from "../../shared/dom.js";
import { getAccount } from "../../shared/legacy-account.js";
import { drawAccountPanel } from "./account-panel.js";
import { drawSignIn } from "./sign-in.js";
import { render } from "./templates.js";

export function openAccountDialog() {
  document.querySelector(".account-dialog")?.remove();
  const { refs } = render("account-dialog");
  const close = openDialog(refs.dialog);
  const panel = { container: refs.content, close, redraw };
  refs.close.addEventListener("click", close);
  redraw();

  function redraw() {
    const account = getAccount();
    if (account && !account.dead) drawAccountPanel(panel, account);
    else drawSignIn(panel, account);
  }
}
