/** Pont vers l'ancien code : compte, synchro, sauvegarde en ligne, membres (js/services/). */
/* global MEP:writable, INBOX:writable */
/* global ACCT, AV, NMS, MINS, MSG, MUS, SES, AGD, SB, cGet, cSet, cStore, cTok, sbF, syncEnable,
   syncKick, syOn, sySetBase, cloudUp, cloudKick, cloudList, cloudGet, hashStr, cDev, myPseudo,
   setPseudo, avLoad, avSet, pubSet, pubRow, blocksRow, onlShare, onlRestart, inboxBanner,
   rolesLoad, tsOffer, topScroll, show, devName, scnAuto, recQ, crown, ROLES, ROK, RERR, RPLUS,
   RTEACH, DEVID */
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
  AGD.cur = null;
  Object.assign(MSG, { conv: null, un: 0 });
  Object.assign(SES, { l: null, cur: null, agg: null });
  Object.assign(MUS, { l: null, cur: null, data: null });
  INBOX = { n: 0, l: [] };
  inboxBanner();
}

// Synchro et sauvegarde en ligne
export const isSyncOn = () => syOn();
/** Adresse du temps réel de Supabase, et jeton du compte. */
export async function getRealtimeAccess() {
  const server = SB.u.replace(/^http/, "ws");
  const key = encodeURIComponent(SB.k);
  const url = `${server}/realtime/v1/websocket?apikey=${key}&vsn=1.0.0`;
  return { url, token: await cTok().catch(() => null) };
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

// Présence en ligne
export const isPresenceShared = () => onlShare();
export function sharePresence(isShared) {
  try {
    localStorage.setItem("tc_onl", isShared ? "1" : "0");
  } catch (error) {
    console.warn("Stockage plein", error);
  }
  onlRestart();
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
export const countMessages = () => INBOX.n;
export function openMessages() {
  tab = "inb";
  show();
  topScroll();
}

// Après la connexion
/** Propose de télécharger la base The Session, si elle manque. */
export const offerTheSession = () => tsOffer();

// Rôles des musiciens
/** Recharge les rôles. Rend `{ error }`, vide si la liste a pu être lue. */
export async function loadRoles() {
  await rolesLoad();
  return { error: ROK ? "" : RERR || "?" };
}
export const getRole = (userId) => ROLES[userId] || {};
export function rememberRole(userId, role) {
  ROLES[userId] = role;
}
/** Colonnes ajoutées après coup à la table des rôles : existent-elles sur le serveur ? */
export const getRoleSupport = () => ({ band: RPLUS, teaching: RTEACH });
export const createRoleBadge = (userId) => toElement(crown(userId));

// Appareil
/** Famille d'appareil : iPhone, iPad, Mac, PC… */
export const getDeviceKind = () => cDev();
/** Identifiant au hasard de cet appareil, sans lien avec la personne. */
export const getDeviceId = () => DEVID;
/** Nom donné à cet appareil par la personne. */
export const getDeviceName = () => devName();
export const isAutoRecognitionOn = () => scnAuto();
export const getRecordingQuality = () => recQ();
