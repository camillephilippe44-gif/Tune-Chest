/** Bandeau « Crée ton compte », ou « connexion expirée », en haut de Mes morceaux. */
import { setCssVariables, toHtml } from "../../shared/dom.js";
import { getTunes } from "../../shared/legacy.js";
import { getAccount } from "../../shared/legacy-account.js";
import { STORAGE } from "../../shared/legacy-profiles.js";
import { openAccountDialog } from "./account-dialog.js";
import { readText, writeText } from "./local-settings.js";
import { render } from "./templates.js";

const REMINDER_DELAY_MS = 14 * 24 * 60 * 60 * 1000;
const MIN_TUNES = 5;

/** L'ancien code place ce texte HTML dans la page ; vide s'il n'y a rien à proposer. */
export function createInvitationHtml() {
  const account = getAccount();
  if (account?.dead) return createBanner("session-expired");
  return !account && isInvitationDue() ? createBanner("invitation") : "";
}

function isInvitationDue() {
  if (readText(STORAGE.hadAccount) || getTunes().length < MIN_TUNES) return false;
  const lastRefusal = Number(readText(STORAGE.invitation)) || 0;
  return Date.now() - lastRefusal >= REMINDER_DELAY_MS;
}

function createBanner(name) {
  const { content, refs } = render(name);
  setCssVariables(refs.banner, { "--rc": "var(--ac)" });
  return toHtml(content);
}

/** Boutons `data-inv` de ces bandeaux, et de ceux de js/features/community/. */
export function mountInvitationButtons() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-inv]");
    if (!button) return;
    if (button.dataset.inv === "go") {
      openAccountDialog();
      return;
    }
    writeText(STORAGE.invitation, String(Date.now()));
    removeInvitation();
  });
}

export function removeInvitation() {
  document.getElementById("invban")?.remove();
}
