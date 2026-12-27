/** Message prêt à partager pour prévenir les musiciens d'un concert en option. */
import { openDialog } from "../../../shared/dom.js";
import { toast, toastWarning } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { describePollDate } from "./poll-dates.js";

export function announceOption(band, option) {
  const { refs } = render("option-message");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.text.value = writeMessage(band, option);
  refs.send.addEventListener("click", async () => {
    if (await sendText(refs.text.value)) close();
  });
}

function writeMessage(band, option) {
  const what = [option.ti, option.lieu].filter(Boolean).join(", ");
  const address = new URL("./", window.location.href).href.split("?")[0];
  return [
    `🎤 ${band.name} : concert en option${what ? ` (${what})` : ""}`,
    ...option.o.map((date) => `• ${describePollDate(date)}`),
    "",
    "Es-tu disponible ? Réponds dans ReelMate, espace Groupe → Agenda :",
    address,
  ].join("\n");
}

/** Ouvre le partage du téléphone ; sans lui, copie le message. Rend `false` si rien n'est parti. */
async function sendText(text) {
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      toast("📋 Message copié", "Colle-le dans votre conversation.");
    }
    return true;
  } catch (error) {
    if (error.name !== "AbortError") toastWarning("Envoi impossible : copie le message à la main.");
    return false;
  }
}
