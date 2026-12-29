/** S'inscrire à une session, ou s'en désinscrire. */
import { confirmAction, describeError, notify, openAccount, toast } from "../../bridges/common.js";
import { getAccount, loadPseudo, publishCatalogue } from "../../bridges/account.js";
import { addMe, isDuplicate, removeMe } from "./store.js";

const PUBLISH_QUESTION =
  "Pour rejoindre une session, ton catalogue doit être visible par les autres musiciens " +
  "(morceaux, partitions, grilles, suites et niveaux ; tes commentaires, étoiles et ta liste " +
  "« à apprendre » restent privés).\n\nRendre ton catalogue visible et rejoindre ?";
const PUBLISH_LABELS = { accept: "🌍 Rendre visible et rejoindre", cancel: "Pas maintenant" };

/** Rend `false`, et le dit, si la personne n'a pas encore de pseudo. */
export async function hasPseudo() {
  if (await loadPseudo()) return true;
  notify("Choisis d’abord ton pseudo dans ⚙ → 👤 Compte.");
  return false;
}

/** Rend `true` si la personne est inscrite à la fin. */
export async function joinSession(sessionId) {
  if (!(await hasPseudo())) {
    openAccount();
    return false;
  }
  if (!getAccount().pub && !(await confirmAction(PUBLISH_QUESTION, PUBLISH_LABELS))) return false;
  try {
    if (!getAccount().pub) await publishCatalogue();
    await addMe(sessionId);
  } catch (error) {
    if (isDuplicate(error)) return true;
    notify(describeError(error));
    return false;
  }
  toast("📍 Inscrit à la session", "Ton catalogue rejoint le répertoire commun");
  return true;
}

/** Rend `true` si la personne est désinscrite. */
export async function leaveSession({ id, name }) {
  if (!(await confirmAction(`Te désinscrire de « ${name} » ?`))) return false;
  try {
    await removeMe(id);
    return true;
  } catch (error) {
    notify(describeError(error));
    return false;
  }
}
