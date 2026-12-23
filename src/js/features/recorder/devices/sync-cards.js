/** Compare les enregistrements de cet appareil avec les fiches du compte, dans les deux sens. */
import { saveData } from "../../../bridges/common.js";
import { storeLocally } from "../storage/recordings.js";
import { registerDevice } from "./identity.js";
import {
  copyFromCard,
  isOnThisDevice,
  listCards,
  listOtherHolders,
  removeOrphanCards,
  updateCard,
} from "./shared-cards.js";

export async function syncCards(recordings) {
  let hasChanged = registerDevice();
  for (const recording of recordings) {
    const update = updateCard(recording);
    if (update.isOutdated) {
      copyFromCard(recording);
      await storeLocally(recording).catch((error) => console.warn("Fiche non mise à jour", error));
    } else if (update.hasChanged) hasChanged = true;
  }
  const hasLeft = leaveMissingCards(recordings);
  const hasOrphans = removeOrphanCards();
  if (hasChanged || hasLeft || hasOrphans) saveData();
}

/** Enregistrements effacés d'ici pendant que la synchro était coupée. */
function leaveMissingCards(recordings) {
  const ids = new Set(recordings.map(({ id }) => id));
  const missing = listCards().filter((card) => isOnThisDevice(card) && !ids.has(card.id));
  for (const card of missing) card.hs = listOtherHolders(card);
  return missing.length > 0;
}
