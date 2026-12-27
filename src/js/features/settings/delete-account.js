/** Fenêtre « Supprimer mon compte » : efface le compte du serveur, jamais le catalogue de l'appareil. */
import { openDialog } from "../../shared/dom.js";
import { describeError, requestServer, toast } from "../../bridges/common.js";
import { forgetAccount } from "../../bridges/account.js";
import { disablePush } from "./push.js";
import { render } from "./templates.js";

const DELETE_FUNCTION = "/rest/v1/rpc/tc_delete_account";

/** `onDeleted` est appelée une fois le compte effacé. */
export function openAccountDeletion({ email }, onDeleted) {
  const { refs } = render("delete-account");
  const close = openDialog(refs.dialog);
  refs.address.textContent = email;
  refs.close.addEventListener("click", close);
  refs.cancel.addEventListener("click", close);
  refs.email.addEventListener("input", () => {
    refs.confirm.disabled = !isSameEmail(refs.email.value, email);
  });
  refs.confirm.addEventListener("click", async () => {
    refs.confirm.disabled = true;
    refs.message.textContent = "Suppression…";
    try {
      await requestServer(DELETE_FUNCTION, { method: "POST", body: "{}" });
    } catch (error) {
      refs.message.textContent = describeFailure(error);
      refs.confirm.disabled = false;
      return;
    }
    await disablePush();
    await forgetAccount();
    close();
    onDeleted();
    toast("Compte supprimé", "Ton catalogue reste sur cet appareil.");
  });
}

export const isSameEmail = (typed, email) =>
  Boolean(email) && typed.trim().toLowerCase() === email.trim().toLowerCase();

/** 404 : la fonction n'est pas encore installée sur le serveur (supabase/2026-12-27-protection.sql). */
export const describeFailure = (error) =>
  error?.status === 404
    ? "Suppression pas encore disponible : rien n’a été effacé. Écris-nous par 💬 Signaler un bug."
    : `Rien n’a été effacé. ${describeError(error)}`;
