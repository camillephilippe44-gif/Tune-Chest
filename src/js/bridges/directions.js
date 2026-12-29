/** Bouton « Itinéraire » : le même choix d'appli de guidage partout. */
import { listDirections } from "../core/directions.js";
import { isAppleDevice } from "../shared/device.js";
import { openActionSheet } from "./songs.js";

/** `place` : `{ address }` ou `{ lat, lon }`. Sans lieu, le bouton disparaît. */
export function mountDirections(button, place) {
  if (!place) {
    button.remove();
    return;
  }
  button.addEventListener("click", () => {
    const links = listDirections(place, { hasAppleMaps: isAppleDevice() });
    openActionSheet("🗺 Itinéraire avec…", links);
  });
}
