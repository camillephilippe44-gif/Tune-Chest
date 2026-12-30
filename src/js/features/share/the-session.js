/** « Proposer sur The Session » : copie les notes, puis ouvre le site, où la personne les colle. */
import { displayTitle } from "../../bridges/common.js";
import { loadSessionId } from "../../bridges/tune.js";
import { openDialog } from "../../shared/dom.js";
import { writeSessionAbc } from "./session-abc.js";
import { render } from "./templates.js";

const TUNES = "https://thesession.org/tunes";

const createAddress = (tune, sessionId) =>
  sessionId ? `${TUNES}/${sessionId}` : `${TUNES}/search?q=${encodeURIComponent(tune.title)}`;

export function openSessionDialog(tune) {
  const { dialog, link, ...refs } = render("the-session").refs;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  refs.title.textContent = `🎻 ${displayTitle(tune.title)}`;
  link.href = createAddress(tune, tune.tsid);
  if (!tune.tsid) findPage(link, tune);
  refs.copy.addEventListener("click", async () => {
    const isCopied = await copyNotes(tune);
    refs.steps.hidden = !isCopied;
    refs.error.hidden = isCopied;
    link.hidden = false;
    if (isCopied) openPage(link.href);
  });
}

/** Cherchée dès l'ouverture : au moment du clic, le navigateur n'attendrait pas. */
async function findPage(link, tune) {
  try {
    link.href = createAddress(tune, await loadSessionId(tune));
  } catch (error) {
    console.warn("Base de The Session illisible", error);
  }
}

async function copyNotes(tune) {
  try {
    await navigator.clipboard.writeText(writeSessionAbc(tune.abc));
    return true;
  } catch (error) {
    console.warn("Copie refusée", error);
    return false;
  }
}

/** Si le navigateur refuse la nouvelle page, le lien reste affiché dans la fenêtre. */
function openPage(address) {
  const page = window.open(address, "_blank");
  if (page) page.opener = null;
}
