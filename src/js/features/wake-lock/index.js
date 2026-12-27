/**
 * Garde l'écran allumé pendant qu'on joue (partition, grille, suite ou paroles en plein écran,
 * concert), pendant que le métronome tourne et pendant qu'on enregistre.
 */
import { provide } from "../../bridges/registry.js";
import { isRecording } from "../../bridges/recorder.js";
import { isVideoPlaying, playVideo, prepareVideo, stopVideo } from "./awake-video.js";
import { needsVideo, readDevice } from "./device.js";

/** Fenêtres pendant lesquelles on joue. */
const PLAYING_WINDOWS = ".song-view, .free-window, #svmod, .full-score, .training-window, .live";
const RETRY_DELAY_MS = 400;
const RETURN_DELAY_MS = 250;

const usesVideo = needsVideo(readDevice());
/** Ce qui demande l'écran allumé sans ouvrir de fenêtre : le métronome. */
const holds = new Set();

let lock = null;
let isUpdating = false;

const isPlaying = () => holds.size > 0 || Boolean(document.querySelector(PLAYING_WINDOWS));

/** Pas de vidéo pendant un enregistrement : son démarrage toucherait au réglage du micro. */
const isNeeded = () =>
  document.visibilityState === "visible" &&
  (usesVideo ? isPlaying() && !isRecording() : isPlaying() || isRecording());

const isKept = () => (usesVideo ? isVideoPlaying() : Boolean(lock));

/** Allume ou laisse s'éteindre l'écran, selon ce qui est affiché. */
async function update() {
  if (isUpdating) return;
  isUpdating = true;
  if (isNeeded()) await keepScreenOn();
  else release();
  isUpdating = false;
}

async function keepScreenOn() {
  if (usesVideo) playVideo();
  else if (!lock || lock.released) lock = await requestLock();
}

/** Refusé en mode économie d'énergie. */
async function requestLock() {
  if (!navigator.wakeLock) return null;
  try {
    const newLock = await navigator.wakeLock.request("screen");
    newLock.addEventListener("release", () => setTimeout(update, RETRY_DELAY_MS));
    return newLock;
  } catch {
    return null;
  }
}

function release() {
  const oldLock = lock;
  lock = null;
  if (oldLock && !oldLock.released) oldLock.release().catch(() => {});
  stopVideo();
}

function holdScreen(reason, isHeld) {
  if (isHeld) holds.add(reason);
  else holds.delete(reason);
  update();
}

provide({ updateWakeLock: update, holdScreen });

document.addEventListener("visibilitychange", () => setTimeout(update, RETURN_DELAY_MS));
new MutationObserver(() => {
  if (isNeeded() !== isKept()) update();
}).observe(document.body, { childList: true });
if (usesVideo) {
  // Un clic simulé par l'appli ne donne pas le droit de lancer la vidéo : on attend un vrai toucher.
  const prepare = (event) => event.isTrusted && prepareVideo();
  document.addEventListener("click", prepare, true);
}
