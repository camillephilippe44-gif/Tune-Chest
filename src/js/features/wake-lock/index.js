/**
 * Garde l'écran allumé pendant qu'on joue (partition, grille, suite ou paroles en plein écran,
 * concert) et pendant qu'on enregistre.
 */
import { provide } from "../../bridges/registry.js";
import { isRecording } from "../../bridges/recorder.js";
import { SILENT_VIDEO } from "./silent-video.js";

/** Fenêtres pendant lesquelles on joue. */
const PLAYING_WINDOWS = ".song-view, .free-window, #svmod, .full-score, .training-window, .live";
const RETRY_DELAY_MS = 400;
const RETURN_DELAY_MS = 250;

let lock = null;
let video = null;
let isUpdating = false;

const isNeeded = () =>
  document.visibilityState === "visible" &&
  (Boolean(document.querySelector(PLAYING_WINDOWS)) || isRecording());

/** Allume ou laisse s'éteindre l'écran, selon ce qui est affiché. */
async function update() {
  if (isUpdating) return;
  isUpdating = true;
  if (isNeeded()) await keepScreenOn();
  else release();
  isUpdating = false;
}

async function keepScreenOn() {
  if (!lock || lock.released) lock = await requestLock();
  if (lock) stopVideo();
  else playVideo();
}

/** Refusé en mode économie d'énergie, et inconnu des vieux iPhone. */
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

function playVideo() {
  video ??= createVideo();
  // Refusé tant que la personne n'a pas touché l'écran : voir `pointerdown` plus bas.
  video.play()?.catch(() => {});
}
function stopVideo() {
  video?.pause();
  video?.remove();
  video = null;
}
function createVideo() {
  const element = document.createElement("video");
  element.className = "wake-lock-video";
  // iOS ne lit la vidéo sans plein écran ni son que si ces deux attributs sont écrits.
  element.setAttribute("playsinline", "");
  element.setAttribute("muted", "");
  element.setAttribute("aria-hidden", "true");
  element.muted = true;
  element.loop = true;
  element.src = SILENT_VIDEO;
  document.body.append(element);
  return element;
}

provide({ updateWakeLock: update });

document.addEventListener("visibilitychange", () => setTimeout(update, RETURN_DELAY_MS));
new MutationObserver(() => {
  if (isNeeded() !== Boolean(lock || video)) update();
}).observe(document.body, { childList: true });
document.addEventListener(
  "pointerdown",
  () => {
    if (video?.paused && isNeeded()) playVideo();
  },
  true,
);
