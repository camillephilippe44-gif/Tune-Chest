/** Profils de l'appareil : plusieurs musiciens, ou plusieurs répertoires, sur un même téléphone. */
import { MAIN_PROFILE, STORAGE } from "../core/storage.js";

const DEFAULT_PROFILES = { cur: MAIN_PROFILE, list: [{ id: MAIN_PROFILE, name: "Moi" }] };

/** `{ cur, list }`, enregistré tel quel ; `acct` sur un profil : il a son propre compte. */
const profiles = readProfiles();

function readProfiles() {
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE.profiles));
  } catch (error) {
    console.warn("Profils illisibles", error);
  }
  if (!Array.isArray(stored?.list) || !stored.list.length) return DEFAULT_PROFILES;
  if (!stored.list.some(({ id }) => id === stored.cur)) stored.cur = stored.list[0].id;
  return stored;
}

/**
 * Profil ouvert au lancement. L'appli ne montre un autre profil qu'après un rechargement : jusque-là,
 * le catalogue et le compte restent ceux-ci.
 */
export const OPENED_PROFILE = profiles.cur;
const openedHasOwnAccount = Boolean(findProfile(OPENED_PROFILE)?.acct);

export function findProfile(id) {
  return profiles.list.find((profile) => profile.id === id);
}
/** `[{ id, name, photo, acct }]`. */
export const getProfiles = () => profiles.list;
export const getCurrentProfileId = () => profiles.cur;
export const getCurrentProfile = () => findProfile(profiles.cur);
/** Vrai si le profil utilisé a son propre compte, à part de celui de l'appareil. */
export const hasOwnAccount = () => openedHasOwnAccount;
/** Profils rattachés au compte utilisé. */
export const listAccountProfiles = () =>
  profiles.list.filter(({ id, acct }) => (openedHasOwnAccount ? id === profiles.cur : !acct));

export function saveProfiles() {
  try {
    localStorage.setItem(STORAGE.profiles, JSON.stringify(profiles));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
export function setProfiles(list) {
  profiles.list = list;
}
export function selectProfile(id) {
  profiles.cur = id;
  saveProfiles();
}
