/** Ce qui attend la personne : messages non lus, morceaux reçus, invitations, demandes d'amis. */
import { getActiveTab, getMyId, isSignedIn, refreshNavigation } from "../../bridges/common.js";
import { countGuestInvitations } from "../../bridges/guest-concerts.js";
import { listInvitations } from "../../bridges/messages.js";
import { countReceivedRequests, loadFriends } from "../../bridges/musicians.js";
import { fetchReceivedShares, fetchUnreadIds } from "./store.js";

const START_DELAY_MS = 5000;
const PERIOD_MS = 60000;
/** Nombre relu par le service worker (src/sw.js), pour la pastille quand l'appli est fermée. */
const BADGE_CACHE = "tc-badge";
const BADGE_PATH = "/tc-badge";

/** `shares` : morceaux reçus `{ id, from_user, from_pseudo, label, msg, nt, ns, created_at }`. */
const inbox = { count: 0, shares: [] };

export const countWaiting = () => inbox.count;
export const getReceivedShares = () => inbox.shares;

/** Demande au serveur ce qui est arrivé. Sans connexion, garde l'ancien nombre. */
export async function checkInbox() {
  if (!isSignedIn() || !getMyId()) return;
  try {
    const shares = await fetchReceivedShares();
    const [invitations, unreadIds, guestCount] = await Promise.all([
      listInvitations(),
      fetchUnreadIds().catch(() => []),
      countGuestInvitations(),
      loadFriends(),
    ]);
    inbox.shares = shares;
    const invitationCount = invitations.length + guestCount;
    inbox.count = shares.length + invitationCount + unreadIds.length + countReceivedRequests();
    showCount();
  } catch (error) {
    console.warn("Boîte de réception non relue", error);
  }
}

/** Retire des messages lus de la pastille 💬, sans attendre le serveur. */
export function removeFromCount(count) {
  inbox.count = Math.max(0, inbox.count - count);
  showCount();
}

export function forgetInbox() {
  inbox.count = 0;
  inbox.shares = [];
  showCount();
}

/** Pastille en haut de l'écran, sur l'onglet (navigation/) et sur l'icône de l'appli. */
export function showCount() {
  if (getMyId()) showOnAppIcon(inbox.count);
  refreshNavigation();
}

async function showOnAppIcon(count) {
  try {
    if (count) await navigator.setAppBadge?.(count);
    else await navigator.clearAppBadge?.();
  } catch (error) {
    console.warn("Pastille de l'icône refusée", error);
  }
  try {
    const cache = await caches.open(BADGE_CACHE);
    await cache.put(BADGE_PATH, new Response(String(count)));
  } catch (error) {
    console.warn("Pastille non gardée", error);
  }
}

/** `showMessages` : l'appli est ouverte par une notification, sur les messages. */
export function startInbox(showMessages) {
  setTimeout(checkInbox, START_DELAY_MS);
  setInterval(checkIfVisible, PERIOD_MS);
  document.addEventListener("visibilitychange", checkIfVisible);
  if (!location.hash.includes("#tab=inb")) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (getActiveTab() !== "inb") showMessages();
}
function checkIfVisible() {
  if (!document.hidden) checkInbox();
}
