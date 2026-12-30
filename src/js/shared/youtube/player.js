/** Suit et commande la vidéo YouTube d'un cadre de la page. */
import { createCommand, isYoutubeOrigin, LISTEN, readInfo, readMessage } from "./messages.js";

const CALL_MS = 500;
/** Sans nouvelles du lecteur, on écoute quand même : la vidéo joue peut-être. */
const SILENT_PLAYER_MS = 5000;

/** `onRefused` : la vidéo ne peut pas être lue ici ; `onInfo` suit l'instant de la lecture. */
export function followPlayer(frame, onRefused, onInfo = () => {}) {
  let state = null;
  let whenStarted = () => {};
  const send = (text) => frame.contentWindow?.postMessage(text, "*");
  const listen = ({ source, origin, data }) => {
    if (source !== frame.contentWindow || !isYoutubeOrigin(origin)) return;
    const next = readMessage(data);
    if (!next) return;
    // Un simple message d'information ne change pas l'état déjà connu.
    const hasStarted = next === "playing" && state !== "playing";
    if (next !== "ready" || !state) state = next;
    onInfo(readInfo(data));
    if (hasStarted) whenStarted();
    if (next === "refused") onRefused();
  };
  window.addEventListener("message", listen);
  const calling = setInterval(() => {
    if (!frame.isConnected) stop();
    else if (!state) send(LISTEN);
  }, CALL_MS);
  function stop() {
    clearInterval(calling);
    window.removeEventListener("message", listen);
  }

  return {
    stop,
    isStopped: () => state === "stopped",
    isPlaying: () => state === "playing",
    /** `action` : à chaque départ de la lecture. */
    onStart: (action) => (whenStarted = action),
    seek: (time) => send(createCommand("seekTo", [time, true])),
    setSpeed: (speed) => send(createCommand("setPlaybackRate", [speed])),
    play: () => send(createCommand("playVideo")),
    pause: () => send(createCommand("pauseVideo")),
    /** Attend que la vidéo joue. Rend `false` si `isCancelled()` ou si le cadre a disparu. */
    async waitForPlaying(isCancelled) {
      const startedAt = Date.now();
      while (frame.isConnected && !isCancelled()) {
        if (state === "playing") return true;
        if (!state && Date.now() - startedAt > SILENT_PLAYER_MS) return true;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return false;
    },
  };
}
