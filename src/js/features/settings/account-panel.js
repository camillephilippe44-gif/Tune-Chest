/** Compte connecté : synchro, sauvegarde en ligne, profil public, notifications. */
import { setTextOrRemove } from "../../shared/dom.js";
import { confirmAction, notify, openPrivacy } from "../../bridges/common.js";
import {
  disableSync,
  drawBlockedMusicians,
  enableSync,
  forgetAccount,
  getAccount,
  isPresenceShared,
  scheduleBackup,
  sharePresence,
  updateAccount,
  uploadBackup,
} from "../../bridges/account.js";
import { formatDateTime } from "./dates.js";
import { openAccountDeletion } from "./delete-account.js";
import { showOnlineBackups } from "./online-backups.js";
import { drawProfileForm } from "./profile-form.js";
import { disablePush } from "./push.js";
import { drawPushPanel } from "./push-panel.js";
import { drawPublicCatalogue } from "./public-catalogue.js";
import { showOwnProfile } from "./own-profile.js";
import { render } from "./templates.js";

export function drawAccountPanel(panel, account, message = "") {
  const { content, refs } = render("account");
  showOwnProfile(refs.profile);
  refs.email.textContent = account.email || "";
  refs.message.textContent = message;
  mountSync(refs, account, panel);
  mountBackup(refs, account, panel);
  refs.presence.checked = isPresenceShared();
  refs.presence.addEventListener("change", () => sharePresence(refs.presence.checked));
  refs.signOut.addEventListener("click", () => signOut(panel));
  refs.privacy.addEventListener("click", openPrivacy);
  refs.deleteAccount.addEventListener("click", () => openAccountDeletion(account, panel.redraw));
  panel.container.replaceChildren(content);

  drawProfileForm(refs.profileForm, {
    onPseudoSaved: () => drawPublicCatalogue(refs.publicCatalogue),
    onLeave: panel.close,
  });
  drawPushPanel(refs.push);
  drawPublicCatalogue(refs.publicCatalogue);
  drawBlockedMusicians(panel.container);
}

function mountSync(refs, { sync, slast: lastSync, serr: error }, panel) {
  refs.sync.checked = Boolean(sync);
  refs.syncState.textContent = describeSync(sync, lastSync);
  setTextOrRemove(refs.syncError, sync && error && ` · ⚠️ ${error}`);
  refs.sync.addEventListener("change", async () => {
    if (!refs.sync.checked) {
      disableSync();
      panel.redraw();
      return;
    }
    refs.sync.disabled = true;
    const isOn = await enableSync();
    if (!isOn) updateAccount({ sync: false });
    panel.redraw();
    if (!isOn) notifySyncFailure();
  });
}

function describeSync(isOn, lastSync) {
  if (!isOn) {
    return "Les modifications faites sur un appareil apparaissent sur les autres en quelques secondes.";
  }
  return lastSync ? `Dernière synchro : ${formatDateTime(lastSync)}` : "Synchro en attente…";
}

function notifySyncFailure() {
  const reason = getAccount()?.serr;
  notify(`Synchro impossible pour le moment${reason ? ` : ${reason}` : "."}`);
}

function mountBackup(refs, { auto, last, err: error }, panel) {
  const say = (text) => {
    refs.message.textContent = text;
  };
  refs.auto.checked = Boolean(auto);
  refs.lastBackup.textContent = last
    ? `Dernier envoi : ${formatDateTime(last)}`
    : "Pas encore d’envoi depuis cet appareil.";
  setTextOrRemove(refs.backupError, error && `⚠️ ${error}`);
  refs.auto.addEventListener("change", () => {
    updateAccount({ auto: refs.auto.checked });
    if (refs.auto.checked) scheduleBackup();
  });
  refs.backUpNow.addEventListener("click", async () => {
    refs.backUpNow.disabled = true;
    say("Envoi…");
    const isSent = await uploadBackup();
    drawAccountPanel(panel, getAccount(), isSent ? "✓ Sauvegarde envoyée." : "");
  });
  refs.showBackups.addEventListener("click", () =>
    showOnlineBackups(refs.backups, { say, onSessionLost: panel.redraw }),
  );
}

async function signOut(panel) {
  const question =
    "Se déconnecter ? Les sauvegardes en ligne restent conservées : tu les retrouveras " +
    "en te reconnectant avec le même email.";
  if (!(await confirmAction(question))) return;
  await disablePush();
  await forgetAccount();
  panel.redraw();
}
