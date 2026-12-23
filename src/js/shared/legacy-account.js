/** Pont vers l'ancien code : compte, synchro, sauvegarde en ligne, membres (js/services/). */
/* global DeviceSync, PublicCatalogue, blocksRow, Presence, Inbox, topScroll, show */
/* global tab:writable */
import { getToken, setAccount, updateAccount } from "../services/account.js";
import { forgetPseudo } from "../services/members.js";
import { REALTIME_URL, SERVER_KEY, SERVER_URL } from "../services/server-address.js";

export { getAccount, rememberSession } from "../services/account.js";
export {
  fetchOnlineBackup,
  getBackupHash,
  isBackupPlanned,
  listOnlineBackups,
  scheduleBackup,
  uploadBackup,
  uploadChanges,
} from "../services/backups.js";
export { getDeviceKind } from "../services/device.js";
export {
  getKnownPseudo,
  getPhoto,
  loadPseudo,
  reloadMembers as reloadPhotos,
  rememberInstruments,
  rememberName,
  rememberPhoto,
  savePseudo,
} from "../services/members.js";
export { hasOwnAccount, listAccountProfiles } from "../services/profiles.js";
export { requestAnonymously } from "../services/server.js";
export { updateAccount };

// Compte de la personne sur cet appareil
/** Ferme la connexion au serveur, puis oublie le compte et ce qu'il avait chargé. */
export async function forgetAccount() {
  try {
    const token = await getToken();
    const headers = { apikey: SERVER_KEY, Authorization: `Bearer ${token}` };
    if (token) await fetch(`${SERVER_URL}/auth/v1/logout`, { method: "POST", headers });
  } catch (error) {
    console.warn("Déconnexion du serveur impossible", error);
  }
  setAccount(null);
  DeviceSync.forgetBase();
  forgetPseudo();
  window.forgetMusicians();
  window.forgetSessions();
  Inbox.forget();
}

// Synchro et sauvegarde en ligne
export const isSyncOn = () => DeviceSync.isOn();
/** Adresse du temps réel de Supabase. */
export const getRealtimeUrl = () => REALTIME_URL;
/** Adresse du temps réel, et jeton du compte. */
export async function getRealtimeAccess() {
  return { url: getRealtimeUrl(), token: await getToken() };
}
/** Rend `true` si la synchro est en marche. */
export const enableSync = () => DeviceSync.enable();
export function disableSync() {
  updateAccount({ sync: false });
  DeviceSync.forgetBase();
}
export const scheduleSync = () => DeviceSync.schedule();

// Présence en ligne (js/features/presence/)
/** La personne accepte de montrer qu'elle est connectée. */
export function isPresenceShared() {
  try {
    return localStorage.getItem("tc_onl") === "1";
  } catch {
    return false;
  }
}
export function sharePresence(isShared) {
  try {
    localStorage.setItem("tc_onl", isShared ? "1" : "0");
  } catch (error) {
    console.warn("Stockage plein", error);
  }
  Presence.reconnect();
}

// Catalogue visible par les autres (js/features/public-catalogue/)
/** Rend visible par les autres musiciens le catalogue du profil utilisé. */
export const publishCatalogue = () => PublicCatalogue.set(true);
/** Profil publié `{ pid }`, `null` si le catalogue est masqué, `undefined` sans réponse. */
export const checkPublication = () => PublicCatalogue.check();
export const setPublication = (isPublic, profileId) => PublicCatalogue.set(isPublic, profileId);
/** Envoie le catalogue visible tout de suite, même s'il n'a pas changé. */
export const sendPublication = () => PublicCatalogue.publishNow();
export const sendChangedPublication = () => PublicCatalogue.publishChanges();
export const schedulePublication = () => PublicCatalogue.schedule();
export const isPublicationPlanned = () => PublicCatalogue.isPlanned();
/** Dessine la liste des musiciens bloqués dans l'élément `#cblk` du panneau. */
export const drawBlockedMusicians = (panel) => blocksRow(panel);
/** Entrées du menu Réglages réservées à l'administrateur (js/features/admin/). */
export const refreshAdminMenu = () => window.admBox();
export const countMessages = () => Inbox.count();
export function openMessages() {
  tab = "inb";
  show();
  topScroll();
}
