/** Réglages : menu ⚙, compte, profils de l'appareil, notifications. */
import { createAvatar } from "../../shared/avatar/avatar.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import { openAccountDialog } from "./account-dialog.js";
import { startAccountTasks } from "./after-sign-in.js";
import { createInvitationHtml, mountInvitationButtons } from "./invitation.js";
import { mountMenu, showLanguage } from "./menu.js";
import { mountDisplayChoices } from "./display-choices.js";
import { startPhotoSync } from "./photo.js";
import { cropPhoto } from "./photo-crop.js";
import { showProfileButton } from "./profile-button.js";
import { startPublication } from "./publication.js";
import { startPushTasks } from "./push.js";
import { mountRecordingChoices } from "./recording-choices.js";
import { restoreFull } from "./restore.js";
import { mountSoundChoices } from "./sound-choices.js";
import { tidyCatalogue } from "./tidy-catalogue.js";
import { openProfilesDialog } from "./profiles-dialog.js";

// Anciens noms, utilisés par js/legacy/, js/features/community/ et js/features/band/.
exposeToLegacy({
  // Fenêtre « Envoyer à un musicien » (js/legacy/12)
  avHtml: (userId, pseudo, size) => createAvatar(userId, pseudo, size).outerHTML,
  openAccount: openAccountDialog,
  openProf: openProfilesDialog,
  profLbl: showProfileButton,
  invHtml: createInvitationHtml,
  menuMark: showLanguage,
  cropPhoto,
  restoreFull,
});

mountMenu();
mountDisplayChoices();
mountSoundChoices();
mountRecordingChoices();
tidyCatalogue();
showProfileButton();
document.getElementById("prof").addEventListener("click", openProfilesDialog);
mountInvitationButtons();
startAccountTasks();
startPushTasks();
startPhotoSync();
startPublication();
