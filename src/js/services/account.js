/** Compte de la personne sur cet appareil, et son jeton de connexion au serveur. */
import { STORAGE } from "../core/storage.js";
import { hasOwnAccount, OPENED_PROFILE } from "./profiles.js";
import { SERVER_KEY, SERVER_URL } from "./server-address.js";

const STORAGE_KEY = hasOwnAccount() ? STORAGE.accountOf(OPENED_PROFILE) : STORAGE.mainAccount;
/** Un jeton est renouvelé un peu avant d'expirer. */
const RENEWAL_MARGIN_MS = 60000;
const DEFAULT_LIFETIME_S = 3600;

/**
 * Compte enregistré, ou `null` : `{ email, uid, at: jeton, rt: jeton de renouvellement, exp, sync,
 * auto, last, pub, dead }`. `dead` : la connexion a expiré, il faut se reconnecter.
 */
export function getAccount() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** `null` oublie le compte. */
export function setAccount(account) {
  try {
    if (account) localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    else localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Compte non enregistré", error);
  }
}

/** Change des réglages du compte : `updateAccount({ auto: true })`. Rien sans compte. */
export function updateAccount(changes) {
  const account = getAccount();
  if (account) setAccount({ ...account, ...changes });
}

/** Compte dont la connexion est valable, ou `null`. */
export function getOpenAccount() {
  const account = getAccount();
  return account && !account.dead ? account : null;
}

/** Enregistre la session donnée par le serveur, en gardant les réglages du compte précédent. */
export function rememberSession(session, previous) {
  const { dead, ...settings } = previous || {};
  const account = {
    ...settings,
    at: session.access_token,
    rt: session.refresh_token,
    exp: Date.now() + (session.expires_in || DEFAULT_LIFETIME_S) * 1000,
    email: session.user?.email || previous?.email || "",
    uid: session.user?.id || previous?.uid || "",
  };
  setAccount(account);
  try {
    localStorage.setItem(STORAGE.hadAccount, "1");
  } catch (error) {
    console.warn("Stockage plein", error);
  }
  return account;
}

let renewal = null;

/** Jeton du compte, renouvelé si besoin ; `null` sans connexion. */
export async function getToken() {
  const account = getOpenAccount();
  if (!account) return null;
  if (account.exp && Date.now() < account.exp - RENEWAL_MARGIN_MS) return account.at;
  renewal ??= renewToken(account).finally(() => {
    renewal = null;
  });
  return renewal;
}

async function renewToken(account) {
  try {
    const response = await fetch(`${SERVER_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SERVER_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: account.rt }),
    });
    const session = await response.json().catch(() => ({}));
    if (response.ok) return rememberSession(session, account).at;
    const isRefused = response.status >= 400 && response.status < 500;
    if (isRefused) setAccount({ ...account, dead: 1 });
  } catch (error) {
    console.warn("Connexion non renouvelée", error);
  }
  return null;
}
