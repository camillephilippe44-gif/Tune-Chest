/** Pont vers l'ancien code : compte, synchro, sauvegarde en ligne, membres (js/services/). */
/* global MEP:writable, INBOX:writable */
/* global ACCT, AV, NMS, MINS, MSG, SB, cGet, cSet, cStore, cTok, sbF, syncEnable,
   syncKick, syOn, sySetBase, cloudUp, cloudKick, cloudList, cloudGet, hashStr, cDev, myPseudo,
   setPseudo, avLoad, avSet, pubSet, pubRow, blocksRow, Presence, inboxBanner,
     topScroll, show, devName, scnAuto, recQ,    DEVID */
/* global tab:writable */
import { toElement } from "./legacy.js";

// Compte de la personne sur cet appareil
/** `{ email, uid, sync, auto, last, dead… }`, ou `null`. `dead` : la connexion a expiré. */
export const getAccount = () => cGet();
/** Change des réglages du compte : `updateAccount({ auto: true })`. Rien sans compte. */
export function updateAccount(changes) {
  const account = cGet();
  if (account) cSet({ ...account, ...changes });
}
/** Vrai si le profil utilisé a son propre compte, à part de celui de l'appareil. */
export const hasOwnAccount = () => ACCT;
export const rememberSession = (session, previous) => cStore(session, previous);
/** Appelle le serveur sans compte. */
export const requestAnonymously = (path, options = {}) => sbF(path, options);

/** Ferme la connexion au serveur, puis oublie le compte et ce qu'il avait chargé. */
export async function forgetAccount() {
  try {
    const token = await cTok();
    const headers = { apikey: SB.k, Authorization: `Bearer ${token}` };
    if (token) await fetch(`${SB.u}/auth/v1/logout`, { method: "POST", headers });
  } catch (error) {
    console.warn("Déconnexion du serveur impossible", error);
  }
  cSet(null);
  sySetBase(null);
  MEP = null;
  Object.assign(MSG, { conv: null, un: 0 });
  window.forgetMusicians();
  window.forgetSessions();
  INBOX = { n: 0, l: [] };
  inboxBanner();
}

// Synchro et sauvegarde en ligne
export const isSyncOn = () => syOn();
/** Adresse du temps réel de Supabase. */
export function getRealtimeUrl() {
  const server = SB.u.replace(/^http/, "ws");
  const key = encodeURIComponent(SB.k);
  return `${server}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`;
}
/** Adresse du temps réel, et jeton du compte. */
export async function getRealtimeAccess() {
  return { url: getRealtimeUrl(), token: await cTok().catch(() => null) };
}
/** Rend `true` si la synchro est en marche. */
export const enableSync = async () => Boolean(await syncEnable());
export function disableSync() {
  updateAccount({ sync: false });
  sySetBase(null);
}
export const scheduleSync = () => syncKick();
/** Envoie une sauvegarde tout de suite. Rend `true` si elle est partie. */
export const uploadBackup = () => cloudUp(true);
export const scheduleBackup = () => cloudKick();
/** Sauvegardes en ligne, de la plus récente à la plus ancienne : `{ id, created_at, nt, ns, dev }`. */
export const listOnlineBackups = () => cloudList();
export const fetchOnlineBackup = (id) => cloudGet(id);
/** Empreinte d'une sauvegarde, sans sa date : évite de renvoyer deux fois la même. */
export const getBackupHash = (backup) => hashStr(JSON.stringify({ ...backup, date: 0 }));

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

// Pseudo, photo et catalogue publics
/** Pseudo de la personne ; vide si pas encore choisi, `null` si on ne peut pas le savoir. */
export const loadPseudo = () => myPseudo();
export const getKnownPseudo = () => MEP?.p;
/** Enregistre le pseudo et le rend ; échoue s'il est pris ou trop court. */
export const savePseudo = (pseudo) => setPseudo(pseudo);
export async function reloadPhoto(userId) {
  delete AV[userId];
  await avLoad([userId]);
}
/** `photo` : image en texte (data:), ou `null` pour la retirer. */
export const savePhoto = (photo) => avSet(photo);
export function rememberName(userId, fullName) {
  NMS[userId] = fullName;
}
export function rememberInstruments(userId, instruments) {
  MINS[userId] = instruments;
}
/** Rend visible par les autres musiciens le catalogue du profil utilisé. */
export const publishCatalogue = () => pubSet(true);
/** Dessine le bloc « Rendre mon catalogue visible » dans l'élément `#cpub` du panneau. */
export const drawPublicCatalogue = (panel) => pubRow(panel);
/** Dessine la liste des musiciens bloqués dans l'élément `#cblk` du panneau. */
export const drawBlockedMusicians = (panel) => blocksRow(panel);
/** Entrées du menu Réglages réservées à l'administrateur (js/features/admin/). */
export const refreshAdminMenu = () => window.admBox();
export const countMessages = () => INBOX.n;
export function openMessages() {
  tab = "inb";
  show();
  topScroll();
}

// Appareil
/** Famille d'appareil : iPhone, iPad, Mac, PC… */
export const getDeviceKind = () => cDev();
/** Identifiant au hasard de cet appareil, sans lien avec la personne. */
export const getDeviceId = () => DEVID;
/** Nom donné à cet appareil par la personne. */
export const getDeviceName = () => devName();
export const isAutoRecognitionOn = () => scnAuto();
export const getRecordingQuality = () => recQ();
