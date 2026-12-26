/** « Proposer sur The Session » : copie les notes, puis ouvre le site, où la personne les colle. */
import { loadSessionId } from "../../bridges/tune.js";
import { writeSessionAbc } from "./session-abc.js";

const TUNES = "https://thesession.org/tunes";

const createAddress = (tune, sessionId) =>
  sessionId ? `${TUNES}/${sessionId}` : `${TUNES}/search?q=${encodeURIComponent(tune.title)}`;

export function fillSessionSection(refs, tunes) {
  const [tune] = tunes;
  if (tunes.length !== 1 || !tune.abc) {
    refs.theSession.remove();
    return;
  }
  const link = refs.theSessionLink;
  link.href = createAddress(tune, tune.tsid);
  if (!tune.tsid) findPage(link, tune);
  refs.theSessionButton.addEventListener("click", async () => {
    const isCopied = await copyNotes(tune);
    refs.theSessionSteps.hidden = !isCopied;
    refs.theSessionError.hidden = isCopied;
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
