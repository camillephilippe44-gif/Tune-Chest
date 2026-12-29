/** ▶ d'un titre de setlist : l'enregistrement du set ou de la chanson, s'il se lit dans l'appli. */
import { bindListenButton } from "../../bridges/songs.js";
import { findBandSet, getItemSong } from "../../bridges/setlists.js";
import { findPlayableLink, listSongLinks } from "../../shared/links.js";
import { BAND_SET, SONG } from "./items.js";

/** Le bouton est retiré quand il n'y a rien à écouter. */
export function mountListenButton(button, item, name) {
  const link = findPlayableLink(listLinks(item));
  if (link) bindListenButton(button, { url: link.u, name });
  else button.remove();
}

function listLinks(item) {
  if (item.k === BAND_SET) return findBandSet(item.z)?.recordings || [];
  const song = item.k === SONG && getItemSong(item);
  return song ? listSongLinks(song) : [];
}
