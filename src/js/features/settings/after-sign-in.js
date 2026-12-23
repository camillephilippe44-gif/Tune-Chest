/** Ce qui suit la connexion au compte : synchro, sauvegarde, nom, catalogue visible. */
import { checkInbox, confirmAction, getTunes, toast } from "../../shared/legacy.js";
import {
  enableSync,
  getAccount,
  listOnlineBackups,
  loadPseudo,
  publishCatalogue,
  scheduleBackup,
  scheduleSync,
  uploadBackup,
} from "../../shared/legacy-account.js";
import { loadRoles } from "../../shared/legacy-roles.js";
import { formatDateTime } from "./dates.js";
import { askIdentityIfMissing } from "./identity-dialog.js";
import { removeInvitation } from "./invitation.js";
import { countContent, restoreOnlineBackup } from "./online-backups.js";

const ROLES_DELAY_MS = 1500;
const IDENTITY_DELAY_MS = 6000;

/** `redraw` redessine la fenêtre du compte. */
export async function finishSignIn(redraw) {
  setTimeout(loadRoles, ROLES_DELAY_MS);
  checkInbox();
  removeInvitation();
  if (await enableSync()) {
    if (getTunes().length) await uploadBackup();
    if (await askIdentityIfMissing()) await publishAutomatically();
    redraw();
    return;
  }

  // Synchro impossible (vieux serveur, coupure…) : au moins la sauvegarde en ligne.
  const [latest] = await listOnlineBackups().catch(() => []);
  if (latest && (await confirmAction(describeExistingBackup(latest)))) {
    await restoreOnlineBackup(latest);
    return;
  }
  await uploadBackup();
  redraw();
  toast("☁️ Sauvegarde en ligne activée", `${getTunes().length} morceaux sauvegardés`);
  if (await askIdentityIfMissing()) redraw();
}

function describeExistingBackup(backup) {
  const device = backup.dev ? `, depuis ${backup.dev}` : "";
  return (
    `Une sauvegarde en ligne existe déjà pour ce compte (${formatDateTime(backup.created_at)}, ` +
    `${countContent(backup)}${device}).\n\n` +
    "OK : la restaurer sur cet appareil (remplace le contenu actuel : " +
    `${getTunes().length} morceaux).\n` +
    "Annuler : garder le contenu de cet appareil et l’envoyer comme nouvelle sauvegarde."
  );
}

/** Rend le catalogue visible, sauf si la personne l'a masqué ou n'a pas de pseudo. */
export async function publishAutomatically() {
  const account = getAccount();
  if (!account || account.dead || account.pubOptOut || account.pub) return false;
  if (!(await loadPseudo())) return false;
  try {
    await publishCatalogue();
  } catch (error) {
    console.warn("Catalogue non publié", error);
    return false;
  }
  toast(
    "🌍 Ton catalogue est visible",
    "Les autres musiciens peuvent voir tes morceaux. Pour le masquer : ⚙ → 👤 Compte",
  );
  return true;
}

/** À chaque ouverture de l'appli, et quand la connexion internet revient. */
export function startAccountTasks() {
  window.addEventListener("online", () => {
    scheduleBackup();
    scheduleSync();
  });
  setTimeout(() => {
    const account = getAccount();
    if (account && !account.nmAsk && navigator.onLine) askIdentityIfMissing();
  }, IDENTITY_DELAY_MS);
}
