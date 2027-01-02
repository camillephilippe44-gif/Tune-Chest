/** Amis : demandes, acceptation, retrait. Les autres écrans s'en servent par js/bridges/musicians.js. */
import { provide } from "../../bridges/registry.js";
import { isSignedIn, openMusicianRequests } from "../../bridges/common.js";
import { updateBadge } from "./badge.js";
import { createButtonsHtml } from "./buttons.js";
import { mountFriendRequests } from "./requests.js";
import {
  actOnFriend,
  canSeeCatalogue,
  friendships,
  getReceivedRequests,
  getStatus,
  listFriends,
  loadFriends,
  onFriendsLoaded,
} from "./store.js";

const FIRST_LOAD_DELAY_MS = 3000;
const REFRESH_INTERVAL_MS = 2 * 60 * 1000;

provide({
  friendships,
  loadFriends,
  listFriends,
  getFriendStatus: getStatus,
  canSeeCatalogue,
  getReceivedRequests,
  actOnFriend,
  createFriendButtons: createButtonsHtml,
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
