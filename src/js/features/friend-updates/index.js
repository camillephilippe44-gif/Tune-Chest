/** Morceaux importés d'un ami : prévient quand il a modifié sa version. */
import { exposeToLegacy } from "../../shared/legacy.js";
import { getUpdates, searchUpdates } from "./store.js";
import { createUpdateCards } from "./update-card.js";

const FIRST_SEARCH_MS = 9000;
const SEARCH_EVERY_MS = 30 * 60 * 1000;

exposeToLegacy({
  // Fiche d'un morceau, par js/shared/legacy-tune.js
  FriendUpdates: {
    createCards: createUpdateCards,
    count: (tune) => getUpdates(tune).length,
  },
});

setTimeout(() => {
  searchUpdates();
  setInterval(() => {
    if (!document.hidden) searchUpdates();
  }, SEARCH_EVERY_MS);
}, FIRST_SEARCH_MS);
