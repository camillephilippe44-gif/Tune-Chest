/** Amis : demandes, acceptation, retrait. Les autres écrans s'en servent par les noms ci-dessous. */
import { exposeToLegacy, isSignedIn, openMusicianRequests } from "../../shared/legacy.js";
import { updateBadge } from "./badge.js";
import { createButtonsHtml } from "./buttons.js";
import { mountFriendRequests } from "./requests.js";
import {
  actOnFriend,
  canSeeCatalogue,
  friendships,
  getReceivedRequests,
  getStatus,
  loadFriends,
  onFriendsLoaded,
} from "./store.js";

const FIRST_LOAD_DELAY_MS = 3000;
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

// Anciens noms, utilisés par js/features/community/ et js/legacy/12-comptes-communaute.js.
exposeToLegacy({
  FR: friendships,
  frLoad: loadFriends,
  frSt: getStatus,
  frOk: canSeeCatalogue,
  frIn: getReceivedRequests,
  frAct: actOnFriend,
  frBtn: createButtonsHtml,
  mountFriendRequests,
});

onFriendsLoaded(updateBadge);
document.getElementById("frq").addEventListener("click", openMusicianRequests);
setTimeout(() => {
  refresh();
  setInterval(refresh, REFRESH_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
  });
}, FIRST_LOAD_DELAY_MS);

function refresh() {
  if (isSignedIn() && navigator.onLine) loadFriends(true);
}
