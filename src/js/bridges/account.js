/** Compte, synchro, sauvegarde en ligne, membres (js/services/). */
import { app } from "./registry.js";
import { getToken, setAccount, updateAccount } from "../services/account.js";
import { forgetPseudo } from "../services/members.js";
import { REALTIME_URL, SERVER_KEY, SERVER_URL } from "../services/server-address.js";
import { forgetSharedCatalogues } from "../services/shared-catalogues.js";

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
  app.deviceSync.forgetBase();
  forgetPseudo();
  app.forgetMusicians();
  await forgetSharedCatalogues();
  app.forgetSessions();
  app.inbox.forget();
  app.guestConcerts.forget();
}

// Synchro et sauvegarde en ligne
export const isSyncOn = () => app.deviceSync.isOn();
/** Adresse du temps réel de Supabase. */
export const getRealtimeUrl = () => REALTIME_URL;
/** Adresse du temps réel, et jeton du compte. */
export async function getRealtimeAccess() {
  return { url: getRealtimeUrl(), token: await getToken() };
}
/** Rend `true` si la synchro est en marche. */
export const enableSync = () => app.deviceSync.enable();
export function disableSync() {
  updateAccount({ sync: false });
  app.deviceSync.forgetBase();
}
export const scheduleSync = () => app.deviceSync.schedule();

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
  app.presence.reconnect();
}

// Catalogue visible par les autres (js/features/public-catalogue/)
/** Rend visible par les autres musiciens le catalogue du profil utilisé. */
export const publishCatalogue = () => app.publicCatalogue.set(true);
/** Profil publié `{ pid }`, `null` si le catalogue est masqué, `undefined` sans réponse. */
export const checkPublication = () => app.publicCatalogue.check();
export const setPublication = (isPublic, profileId) => app.publicCatalogue.set(isPublic, profileId);
/** Envoie le catalogue visible tout de suite, même s'il n'a pas changé. */
export const sendPublication = () => app.publicCatalogue.publishNow();
/** N'envoie que ce qui a changé ; réessaie tout seul si le réseau a manqué. */
export const sendChangedPublication = () => app.publicCatalogue.sendPlanned();
export const publishSoon = () => app.publicCatalogue.publishSoon();
export const schedulePublication = () => app.publicCatalogue.schedule();
export const isPublicationPlanned = () => app.publicCatalogue.isPlanned();
/** Dessine la liste des musiciens bloqués dans l'élément `#cblk` du panneau. */
export const drawBlockedMusicians = (panel) => app.drawBlockedMusicians(panel);
/** Entrées du menu Réglages réservées à l'administrateur (js/features/admin/). */
export const refreshAdminMenu = () => app.drawAdminMenu();
export const countMessages = () => app.inbox.count();
export function openMessages() {
  app.activeTab = "inb";
  app.showCurrentScreen();
  app.scrollToTop();
}
