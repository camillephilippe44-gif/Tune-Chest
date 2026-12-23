/** iPhone : pas de zoom automatique en touchant un champ (le zoom à deux doigts reste possible). */

const VIEWPORT = "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover";

/** Un iPad récent se présente comme un Mac, mais avec un écran tactile. */
function isAppleTouchDevice({ userAgent, maxTouchPoints }) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

export function preventFieldZoom() {
  if (!isAppleTouchDevice(navigator)) return;
  document.querySelector("meta[name=viewport]")?.setAttribute("content", VIEWPORT);
}
