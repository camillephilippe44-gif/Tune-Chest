/** Sauvegardes : contenu complet, et envoi automatique sur le compte (table `backups`). */
import { STORAGE } from "../core/storage.js";
import { getAccount, getOpenAccount, setAccount, updateAccount } from "./account.js";
import { getCatalogue, getProfileCatalogue, onCatalogueSaved } from "./catalogue.js";
import { getDeviceKind } from "./device.js";
import { hashText } from "./hash.js";
import { getCurrentProfileId, hasOwnAccount, listAccountProfiles } from "./profiles.js";
import { describeError, requestServer } from "./server.js";

const TABLE = "/rest/v1/backups";
const FORMAT = { app: "tune-chest-full", v: 3 };
/** Les changements qui se suivent partent ensemble. */
const UPLOAD_DELAY_MS = 2 * 60 * 1000;
const LISTED_BACKUPS = 40;
/** Avec la synchro, le compte a déjà la dernière version : une copie de temps en temps suffit. */
const MIN_INTERVAL_MS = 3 * 60 * 60 * 1000;

/** Tout ce que l'appli garde pour ce compte : catalogue de chaque profil, langue et favoris. */
export function buildFullBackup() {
  const current = getCurrentProfileId();
  const nameProfile = (id) => (hasOwnAccount() ? "main" : id);
  return {
    ...FORMAT,
    date: new Date().toISOString(),
    S: getCatalogue(),
    lang: readText(STORAGE.language),
    fv: readText(STORAGE.favorites),
    cur: nameProfile(current),
    profiles: listAccountProfiles().map(({ id, name, photo }) => ({
      id: nameProfile(id),
      name,
      photo: photo || "",
      S: getProfileCatalogue(id),
    })),
  };
}

function readText(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Empreinte d'une sauvegarde, sans sa date : évite de renvoyer deux fois la même. */
export const getBackupHash = (backup) => hashText(JSON.stringify({ ...backup, date: 0 }));

let timer = null;
let isUploading = false;
export const isBackupPlanned = () => Boolean(timer);

export function scheduleBackup() {
  if (!getOpenAccount()?.auto) return;
  clearTimeout(timer);
  timer = setTimeout(uploadChanges, UPLOAD_DELAY_MS);
}
onCatalogueSaved(scheduleBackup);

/** Envoie une sauvegarde si elle est activée et si quelque chose a changé. */
export async function uploadChanges() {
  cancelTimer();
  const account = getOpenAccount();
  if (!account?.auto || isUploading) return false;
  const backup = buildFullBackup();
  if (!countAll(backup, "tunes") || getBackupHash(backup) === account.h) return false;
  if (account.sync && (await hasRecentBackup())) return false;
  return upload(backup, account);
}

/** Une copie récente existe, peut-être envoyée par un autre appareil du compte. */
async function hasRecentBackup() {
  try {
    const query = "select=created_at&order=created_at.desc&limit=1";
    const [latest] = (await requestServer(`${TABLE}?${query}`)) || [];
    return Boolean(latest) && Date.now() - Date.parse(latest.created_at) < MIN_INTERVAL_MS;
  } catch (error) {
    console.warn("Dernière sauvegarde inconnue", error);
    return false;
  }
}

/** Envoie une sauvegarde tout de suite. Rend `true` si elle est partie. */
export async function uploadBackup() {
  cancelTimer();
  const account = getOpenAccount();
  if (!account || isUploading) return false;
  return upload(buildFullBackup(), account);
}

function cancelTimer() {
  clearTimeout(timer);
  timer = null;
}

const countAll = ({ profiles }, name) =>
  profiles.reduce((total, { S: catalogue }) => total + (catalogue?.[name] || []).length, 0);

/** Le catalogue ouvert, S, est aussi dans la liste des profils : inutile de l'envoyer deux fois. */
export function packBackup({ S: catalogue, ...backup }) {
  const isListed = backup.profiles.some(({ id }) => id === backup.cur);
  return isListed ? backup : { ...backup, S: catalogue };
}
/** Remet S à sa place ; les anciennes sauvegardes l'ont déjà. */
export function unpackBackup(backup) {
  if (!backup || backup.S) return backup;
  const current = backup.profiles?.find(({ id }) => id === backup.cur);
  return current ? { ...backup, S: current.S } : backup;
}

async function upload(backup, account) {
  isUploading = true;
  // Calculée avant l'envoi : le catalogue peut changer pendant.
  const hash = getBackupHash(backup);
  try {
    await requestServer(TABLE, {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        data: packBackup(backup),
        nt: countAll(backup, "tunes"),
        ns: countAll(backup, "sets"),
        dev: getDeviceKind(),
      }),
    });
    const { err, ...settings } = getAccount() || account;
    setAccount({ ...settings, h: hash, last: Date.now() });
    return true;
  } catch (error) {
    updateAccount({ err: describeError(error) });
    return false;
  } finally {
    isUploading = false;
  }
}

/** Sauvegardes en ligne, de la plus récente à la plus ancienne : `{ id, created_at, nt, ns, dev }`. */
export async function listOnlineBackups() {
  const query = `select=id,created_at,nt,ns,dev&order=created_at.desc&limit=${LISTED_BACKUPS}`;
  return (await requestServer(`${TABLE}?${query}`)) || [];
}

export async function fetchOnlineBackup(id) {
  const rows = await requestServer(`${TABLE}?select=data&id=eq.${encodeURIComponent(id)}`);
  return unpackBackup(rows?.[0]?.data);
}
