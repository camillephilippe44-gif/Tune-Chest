/** Fenêtre « Profils » : plusieurs musiciens sur un même appareil. */
import { openDialog } from "../../shared/dom.js";
import { askText, confirmAction, notify, toast } from "../../shared/legacy.js";
import { getAccount } from "../../shared/legacy-account.js";
import {
  findProfile,
  getCurrentProfileId,
  getProfiles,
  saveProfiles,
} from "../../shared/legacy-profiles.js";
import { savePhoto } from "./photo.js";
import { choosePhoto } from "./photo-file.js";
import { createProfilePhoto, showProfileButton } from "./profile-button.js";
import {
  countTunes,
  createProfile,
  deleteProfile,
  getAccountEmail,
  getProfileUserId,
  MAIN_PROFILE_ID,
  reattachProfile,
  renameProfile,
  separateProfile,
  switchProfile,
} from "./profiles.js";
import { render } from "./templates.js";

const PHOTO_SIZE = 44;

export function openProfilesDialog() {
  const { refs } = render("profiles");
  const close = openDialog(refs.dialog);
  let profileWithOptions = null;

  function drawProfiles() {
    refs.profiles.replaceChildren(...getProfiles().flatMap(createRows));
  }
  function createRows(profile) {
    const isOpen = profile.id === profileWithOptions;
    const row = createProfileRow(profile, {
      isOpen,
      redraw: drawProfiles,
      toggleOptions() {
        profileWithOptions = isOpen ? null : profile.id;
        drawProfiles();
      },
    });
    return isOpen ? [row, createOptions(profile, drawProfiles)] : [row];
  }

  refs.close.addEventListener("click", close);
  refs.create.addEventListener("click", () => {
    const name = refs.newName.value.trim();
    if (!name) {
      notify("Donne un nom au profil.");
      return;
    }
    if (!createProfile(name)) return;
    toast("Profil créé", name);
    refs.newName.value = "";
    drawProfiles();
  });
  drawProfiles();
}

function createProfileRow(profile, { isOpen, redraw, toggleOptions }) {
  const { content, refs } = render("profile");
  refs.changePhoto.prepend(createProfilePhoto(profile, PHOTO_SIZE));
  refs.name.textContent = profile.name;
  refs.details.textContent = describeProfile(profile);
  if (profile.id !== getCurrentProfileId()) refs.current.remove();
  refs.options.classList.toggle("on", isOpen);
  refs.changePhoto.addEventListener("click", async () => {
    await changePhoto(profile);
    redraw();
  });
  refs.select.addEventListener("click", () => switchProfile(profile.id));
  refs.options.addEventListener("click", toggleOptions);
  return content;
}

function describeProfile({ id, acct: hasOwnAccount }) {
  const tuneCount = countTunes(id);
  return `${tuneCount} morceau${tuneCount > 1 ? "x" : ""} · ${describeAccount(id, hasOwnAccount)}`;
}

function describeAccount(id, hasOwnAccount) {
  if (id === MAIN_PROFILE_ID) return "ton compte";
  if (!hasOwnAccount) return "utilise ton compte";
  return `🔑 son propre compte (${getAccountEmail(id) || "pas encore connecté"})`;
}

async function changePhoto(profile) {
  let photo;
  try {
    photo = await choosePhoto();
  } catch {
    notify("Photo illisible.");
    return;
  }
  if (!photo) return;
  profile.photo = photo;
  saveProfiles();
  showProfileButton();
  const userId = getProfileUserId(profile);
  const isShownToOthers =
    profile.id === getCurrentProfileId() && userId && userId === getAccount()?.uid;
  if (isShownToOthers) {
    savePhoto(photo).catch((error) => console.warn("Photo non envoyée", error));
  }
}

function createOptions(profile, redraw) {
  const { content, refs } = render("profile-options");
  const isMain = profile.id === MAIN_PROFILE_ID;
  if (isMain || profile.acct) refs.separate.remove();
  if (isMain || !profile.acct) refs.reattach.remove();
  const actions = {
    rename: askNewName,
    separate: askSeparation,
    reattach: askReattachment,
    delete: askDeletion,
  };
  for (const [name, action] of Object.entries(actions)) {
    refs[name].addEventListener("click", async () => {
      await action(profile);
      redraw();
    });
  }
  return content;
}

async function askNewName({ id, name }) {
  const newName = (await askText("Nouveau nom du profil ?", name))?.trim();
  if (!newName) return;
  renameProfile(id, newName);
  showProfileButton();
}

async function askSeparation({ id, name }) {
  const question =
    `Donner à « ${name} » son propre compte ReelMate ?\n\n` +
    "Ce profil apparaîtra comme un musicien à part entière (catalogue visible, messages, " +
    "sessions…), avec sa propre adresse email. Tu passeras de l’un à l’autre en changeant " +
    "de profil, sur ce même téléphone.\n\n" +
    "Son catalogue ne sera plus sauvegardé dans ton compte, mais dans le sien.";
  if (!(await confirmAction(question))) return;
  separateProfile(id);
  const goThere = `Passer sur le profil « ${name} » maintenant pour créer son compte ?`;
  const isWanted = await confirmAction(goThere);
  if (id === getCurrentProfileId()) location.reload();
  else if (isWanted) switchProfile(id);
}

async function askReattachment({ id, name }) {
  const question =
    `Remettre « ${name} » sous ton compte ?\n\n` +
    "Son compte en ligne n’est pas supprimé, mais il sera déconnecté de ce téléphone. " +
    "Son catalogue sera de nouveau sauvegardé avec le tien.";
  if (!(await confirmAction(question))) return;
  reattachProfile(id);
  if (id === getCurrentProfileId()) location.reload();
}

async function askDeletion({ id }) {
  if (getProfiles().length < 2) {
    notify("Il faut garder au moins un profil.");
    return;
  }
  const { name } = findProfile(id);
  const question = `Supprimer le profil « ${name} » et tout son catalogue ? (action définitive)`;
  if (await confirmAction(question)) deleteProfile(id);
}
