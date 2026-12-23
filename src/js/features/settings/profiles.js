/** Profils de l'appareil : création, changement, suppression, compte à part. */
import { getData, notify, saveData } from "../../shared/legacy.js";
import {
  findProfile,
  getCurrentProfileId,
  getProfiles,
  saveProfiles,
  selectProfile,
  setProfiles,
  STORAGE,
} from "../../shared/legacy-profiles.js";
import { readText } from "./local-settings.js";

export const MAIN_PROFILE_ID = "main";

export function countTunes(id) {
  if (id === getCurrentProfileId()) return getData().tunes.length;
  return readJson(STORAGE.catalogueOf(id))?.tunes?.length || 0;
}

/** Identifiant du compte d'un profil, s'il est connecté ; sinon `null`. */
export function getProfileUserId({ id, acct: hasOwnAccount }) {
  if (!hasOwnAccount && id !== MAIN_PROFILE_ID) return null;
  const account = readJson(hasOwnAccount ? STORAGE.accountOf(id) : STORAGE.mainAccount);
  return account && !account.dead ? account.uid : null;
}

/** Email du compte propre à ce profil ; vide s'il n'est pas connecté. */
export function getAccountEmail(id) {
  const account = readJson(STORAGE.accountOf(id));
  return (!account?.dead && account?.email) || "";
}

function readJson(key) {
  try {
    return JSON.parse(readText(key) || "null");
  } catch {
    return null;
  }
}

/** Rend `false` si l'appareil n'a plus de place. */
export function createProfile(name) {
  const id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;
  try {
    localStorage.setItem(STORAGE.catalogueOf(id), JSON.stringify({ tunes: [], sets: [] }));
  } catch {
    notify("Stockage plein : profil non créé.");
    return false;
  }
  getProfiles().push({ id, name });
  saveProfiles();
  return true;
}

export function switchProfile(id) {
  if (id === getCurrentProfileId()) return;
  saveData();
  selectProfile(id);
  location.reload();
}

export function renameProfile(id, name) {
  findProfile(id).name = name;
  saveProfiles();
}

/** Supprime le profil et son catalogue. Recharge l'appli si c'était le profil utilisé. */
export function deleteProfile(id) {
  localStorage.removeItem(STORAGE.catalogueOf(id));
  forgetProfileAccount(id);
  setProfiles(getProfiles().filter((profile) => profile.id !== id));
  if (id !== getCurrentProfileId()) {
    saveProfiles();
    return;
  }
  selectProfile(getProfiles()[0].id);
  location.reload();
}

/** Le profil aura sa propre adresse email et sa propre sauvegarde. */
export function separateProfile(id) {
  findProfile(id).acct = true;
  saveProfiles();
}

/** Le catalogue du profil est de nouveau sauvegardé avec le compte de l'appareil. */
export function reattachProfile(id) {
  delete findProfile(id).acct;
  forgetProfileAccount(id);
  saveProfiles();
}

function forgetProfileAccount(id) {
  localStorage.removeItem(STORAGE.accountOf(id));
  localStorage.removeItem(STORAGE.syncOf(id));
}
