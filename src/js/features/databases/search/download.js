/** Bouton qui télécharge The Session, avec l'avancement écrit au-dessus. */
import { notify, toast } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { describeDownloadError } from "../the-session/files.js";
import { updateTunes } from "../the-session/update.js";

/** `templateName` : gabarit avec `status` et `button`. `onDone` est appelée si tout s'est bien passé. */
export function createDownload(templateName, onDone) {
  const { content, refs } = render(templateName);
  refs.button.addEventListener("click", async () => {
    refs.button.disabled = true;
    if (await downloadTheSession((text) => setStatus(refs.status, text))) onDone();
    refs.button.disabled = false;
  });
  return content;
}

function setStatus(element, text) {
  element.textContent = text;
}

/** Rend `true` si la base est à jour ; sinon dit pourquoi. */
export async function downloadTheSession(say) {
  try {
    await updateTunes(say);
    notify("Catalogue The Session à jour.");
    toast("Catalogue The Session à jour", "");
    return true;
  } catch (error) {
    const reason = describeDownloadError(error);
    const message = `Mise à jour impossible : ${reason}. Réessaie dans un moment.`;
    say(message);
    notify(message);
    return false;
  }
}
