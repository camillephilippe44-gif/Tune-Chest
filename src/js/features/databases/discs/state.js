/** Ce que montre l'écran Discographie. */
import { openTab, scrollToTop, stopPlayback } from "../../../bridges/common.js";

const TAB = "disco";
const FROM_SEARCH = "add";
const RETURN_DELAY = 250;

/** Écran précédent, quand on passe d'un disque à un autre : ce que montrait `view`. */
let previous = null;
/** Hauteur où l'on était dans l'écran d'origine. */
let scroll = 0;

/**
 * `text` : recherche ; `artist` : seulement cet artiste, ou `null` ; `discKey` : disque ouvert, ou
 * `null` ; `origin` : onglet d'où l'on vient, ou `null`.
 */
export const view = { text: "", artist: null, discKey: null, origin: null };

export function openDiscs({ artist, discKey = null, origin = FROM_SEARCH }) {
  previous = origin === TAB ? { ...view, previous, scroll } : null;
  scroll = window.scrollY;
  Object.assign(view, { text: artist || "", artist, discKey, origin });
  stopPlayback();
  openTab(TAB);
  scrollToTop();
}
/** Revient à l'endroit d'où l'on a ouvert la discographie. */
export function goBack() {
  const { origin } = view;
  const wantedScroll = scroll;
  stopPlayback();
  if (previous) {
    const { previous: older, scroll: olderScroll, ...shown } = previous;
    Object.assign(view, shown);
    previous = older;
    scroll = olderScroll;
  } else {
    Object.assign(view, { origin: null, artist: null });
  }
  openTab(origin);
  scrollToTop();
  // Le temps que la carte et ses partitions se redessinent.
  setTimeout(() => window.scrollTo(0, wantedScroll), RETURN_DELAY);
}
export function forgetOrigin() {
  previous = null;
  Object.assign(view, { origin: null, artist: null });
}
