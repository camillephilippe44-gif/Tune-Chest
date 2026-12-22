/** Sauvegardes en ligne du compte : liste et restauration. */
import { confirmAction, describeError, notify } from "../../shared/legacy.js";
import {
  fetchOnlineBackup,
  getBackupHash,
  listOnlineBackups,
  updateAccount,
} from "../../shared/legacy-account.js";
import { formatDateTime } from "./dates.js";
import { restoreFull } from "./restore.js";
import { render } from "./templates.js";

/** `onSessionLost` est appelée si la connexion au compte a expiré. */
export async function showOnlineBackups(container, { say, onSessionLost }) {
  container.replaceChildren(render("backups-loading").content);
  try {
    const backups = await listOnlineBackups();
    if (backups.length) {
      container.replaceChildren(render("backups-title").content, ...backups.map(createRow));
    } else {
      container.replaceChildren(render("no-backup").content);
    }
  } catch (error) {
    container.replaceChildren();
    say(describeError(error));
    if (error.auth) onSessionLost();
  }
}

function createRow(backup) {
  const { content, refs } = render("backup");
  const device = backup.dev ? ` · ${backup.dev}` : "";
  refs.description.textContent = `${formatDateTime(backup.created_at)} · ${countContent(backup)}${device}`;
  refs.restore.addEventListener("click", () => restoreOnlineBackup(backup));
  return content;
}

export const countContent = ({ nt: tunes, ns: sets }) => `${tunes} morceaux, ${sets} suites`;

export async function restoreOnlineBackup(backup) {
  if (!(await confirmAction(describeRestoration(backup)))) return;
  let content;
  try {
    content = await fetchOnlineBackup(backup.id);
  } catch (error) {
    notify(describeError(error));
    return;
  }
  if (!content?.S) {
    notify("Sauvegarde introuvable.");
    return;
  }
  if (!restoreFull(content)) return;
  updateAccount({ h: getBackupHash(content) });
  location.reload();
}

function describeRestoration(backup) {
  const device = backup.dev ? `, envoyée depuis ${backup.dev}` : "";
  return (
    `Restaurer la sauvegarde en ligne du ${formatDateTime(backup.created_at)} ` +
    `(${countContent(backup)}${device}) ? ` +
    "Le contenu actuel de l’appli sur cet appareil sera remplacé."
  );
}
