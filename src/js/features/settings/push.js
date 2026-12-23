/** Notifications de cet appareil : autorisation, abonnement, renvoi régulier au serveur. */
import { checkInbox, describeError, requestServer } from "../../shared/legacy.js";
import { getAccount, getDeviceKind, openMessages } from "../../shared/legacy-account.js";
import { readText, writeText } from "./local-settings.js";
import { isInstalledApp } from "../../shared/device.js";

const PUBLIC_KEY =
  "BLQZH5ACsvT0V2Dr8c-ATrsOaXMv3PAqRjjJBzTHOI5LLYYSimCBCkRURx9LqK4ZYM1bIWB8vSnJ_uxlG8RktJ4";
const TABLE = "/rest/v1/push_subs";
const REGISTERED_KEY = "tc_pushep";
const WORKER_TIMEOUT_MS = 4000;
const FIRST_CHECK_DELAY_MS = 6000;

export const SUPPORTED = "ok";
/** Sur iPhone et iPad, les notifications n'existent que dans l'appli installée. */
export const NEEDS_INSTALLATION = "ios-browser";
export const UNSUPPORTED = "no";

export function getPushSupport() {
  if (isAppleMobile() && !isInstalledApp()) return NEEDS_INSTALLATION;
  const isSupported =
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  return isSupported ? SUPPORTED : UNSUPPORTED;
}

/** Un iPad se présente comme un Mac, mais avec un écran tactile. */
const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const isPushAllowed = () => Notification.permission === "granted";
export async function isPushOn() {
  if (getPushSupport() !== SUPPORTED || !isPushAllowed()) return false;
  return Boolean(await getSubscription());
}

/** À appeler au moment du toucher : l'iPhone n'accepte pas la demande plus tard. */
export async function enablePush() {
  const support = getPushSupport();
  if (support === NEEDS_INSTALLATION) {
    throw new Error(
      "Sur iPhone/iPad, les notifications ne marchent que dans l’appli installée " +
        "sur l’écran d’accueil (pas dans Safari).",
    );
  }
  if (support !== SUPPORTED) {
    throw new Error("Cet appareil ou ce navigateur ne gère pas les notifications.");
  }
  const permission = await Notification.requestPermission();
  if (permission === "denied") {
    throw new Error(
      "Notifications refusées. Pour les réactiver : " +
        "Réglages de l’iPhone → Notifications → ReelMate.",
    );
  }
  if (permission !== "granted") throw new Error("Notifications non autorisées.");
  await registerDevice();
}

export async function disablePush() {
  const subscription = await getSubscription();
  if (!subscription) return;
  try {
    await requestServer(`${TABLE}?endpoint=eq.${encodeURIComponent(subscription.endpoint)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
  } catch (error) {
    console.warn("Abonnement non effacé du serveur", error);
  }
  writeText(REGISTERED_KEY, "");
  await subscription.unsubscribe().catch(() => {});
}

/** Abonne l'appareil si besoin, et le déclare au serveur pour le compte utilisé. */
export async function registerDevice() {
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeKey(PUBLIC_KEY),
    }));
  const { endpoint, keys } = subscription.toJSON();
  const { uid } = getAccount();
  await saveSubscription({
    endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    user_id: uid,
    dev: getDeviceKind(),
  });
  writeText(REGISTERED_KEY, `${endpoint}|${uid}`);
}

async function saveSubscription(subscription) {
  const save = (conflict) =>
    requestServer(`${TABLE}?on_conflict=${conflict}`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(subscription),
    });
  try {
    await save("endpoint,user_id");
  } catch {
    await save("endpoint");
  }
}

/** Abonnement de l'appareil, ou `null`. N'attend pas un service worker absent. */
async function getSubscription() {
  if (!("serviceWorker" in navigator)) return null;
  const timeout = new Promise((resolve) => setTimeout(resolve, WORKER_TIMEOUT_MS));
  try {
    const registration = await Promise.race([navigator.serviceWorker.ready, timeout]);
    return (await registration?.pushManager.getSubscription()) ?? null;
  } catch {
    return null;
  }
}

function decodeKey(base64Url) {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(base64 + padding), (character) => character.charCodeAt(0));
}

export function startPushTasks() {
  setTimeout(refreshRegistration, FIRST_CHECK_DELAY_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshRegistration();
  });
  navigator.serviceWorker?.addEventListener("message", (event) => {
    if (event.data?.tc !== "open-inbox") return;
    openMessages();
    checkInbox();
  });
}

/** L'iPhone change parfois l'abonnement : on le renvoie au serveur quand il n'est plus le même. */
async function refreshRegistration() {
  const account = getAccount();
  if (getPushSupport() !== SUPPORTED || !isPushAllowed()) return;
  if (!account?.uid || account.dead) return;
  const endpoint = (await getSubscription())?.endpoint;
  if (endpoint && readText(REGISTERED_KEY) === `${endpoint}|${account.uid}`) return;
  try {
    await registerDevice();
  } catch (error) {
    console.warn("Abonnement non renvoyé :", describeError(error));
  }
}
