/** Catalogue visible par les autres : mis à jour tout seul, et proposé une seule fois. */
import { confirmAction, getTunes } from "../../shared/legacy.js";
import {
  checkPublication,
  getAccount,
  isPublicationPlanned,
  loadPseudo,
  schedulePublication,
  sendChangedPublication,
  updateAccount,
} from "../../shared/legacy-account.js";
import { publishAutomatically } from "./after-sign-in.js";

const START_DELAY_MS = 8000;
const QUESTION =
  "🌍 Nouveau : partage ton catalogue avec les autres musiciens (onglet Musiciens, " +
  "répertoires de session).\n\nTes commentaires, étoiles et ta liste « à apprendre » restent " +
  "privés. Tu peux le masquer à tout moment dans ⚙ → 👤 Compte.\n\nRendre ton catalogue visible ?";

export function startPublication() {
  setTimeout(checkAtStart, START_DELAY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) publishBeforeLeaving();
  });
  window.addEventListener("pagehide", publishBeforeLeaving);
}

function publishBeforeLeaving() {
  if (!isPublicationPlanned()) return;
  sendChangedPublication().catch((error) => console.warn("Catalogue non publié", error));
}

async function checkAtStart() {
  const publication = await checkPublication();
  if (publication) schedulePublication();
  else if (publication === null) await offerPublication();
}

async function offerPublication() {
  const account = getAccount();
  if (!account || account.dead || account.pubOptOut || account.pubAsked) return;
  if (!getTunes().length || !(await loadPseudo())) return;
  updateAccount({ pubAsked: true });
  if (await confirmAction(QUESTION)) publishAutomatically();
  else updateAccount({ pubOptOut: true });
}
