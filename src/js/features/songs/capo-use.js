/** Le capo d'une chanson, caché dans un groupe où je joue d'un instrument qui n'en utilise pas. */
import { canUseCapoInBand } from "../../bridges/songs.js";
import { findBand } from "./library.js";
import { getChosenCapo } from "./view-settings.js";

export function canUseCapo(song) {
  const band = findBand(song);
  return !band || canUseCapoInBand(band);
}

/** Case du capo s'il est activé, sinon 0. */
export const getCapo = (song) => (canUseCapo(song) ? getChosenCapo(song) : 0);
