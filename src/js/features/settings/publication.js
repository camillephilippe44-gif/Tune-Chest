/** Catalogue visible par les autres : mis à jour tout seul, et proposé une seule fois. */
import { confirmAction, getTunes } from "../../bridges/common.js";
import {
  checkPublication,
  getAccount,
  isPublicationPlanned,
  loadPseudo,
  publishSoon,
  sendChangedPublication,
  updateAccount,
} from "../../bridges/account.js";
import { publishAutomatically } from "./after-sign-in.js";

const START_DELAY_MS = 8000;
const QUESTION =
  "🌍 Nouveau : partage ton catalogue avec les autres musiciens (onglet Musiciens, " +
  "répertoires de session).\n\nTes commentaires, étoiles et ta liste « à apprendre » restent " +
  "privés. Tu peux le masquer à tout moment dans ⚙ → 👤 Compte.\n\nRendre ton catalogue visible ?";
const LABELS = { accept: "🌍 Rendre visible", cancel: "🔒 Garder privé" };

export function startPublication() {
  setTimeout(checkAtStart, START_DELAY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) publishBeforeLeaving();
    // L'envoi fait en partant a pu être coupé par le téléphone.
    else publishSoon();
  });
  window.addEventListener("online", publishSoon);
  window.addEventListener("pagehide", publishBeforeLeaving);
}

function publishBeforeLeaving() {
  if (isPublicationPlanned()) sendChangedPublication();
}

async function checkAtStart() {
  const publication = await checkPublication();
  if (publication) publishSoon();
  else if (publication === null) await offerPublication();
}

async function offerPublication() {
  const account = getAccount();
  if (!account || account.dead || account.pubOptOut || account.pubAsked) return;
  if (!getTunes().length || !(await loadPseudo())) return;
  updateAccount({ pubAsked: true });
  if (await confirmAction(QUESTION, LABELS)) publishAutomatically();
  else updateAccount({ pubOptOut: true });
}
