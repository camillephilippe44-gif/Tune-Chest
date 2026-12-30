/**
 * Garde l'écran allumé dans tout ce qui s'affiche en plein écran pour jouer (partition, grille,
 * suite, paroles, setlist, Live, Réviser, céilí), pendant une lecture (partition, enregistrement),
 * pendant que le métronome tourne et pendant qu'on enregistre.
 */
import { provide } from "../../bridges/registry.js";
import { isRecording } from "../../bridges/recorder.js";
import { onPlaybackChange } from "../../shared/playback/player.js";
import {
  isVideoPlaying,
  listPlayingAudio,
  playVideo,
  prepareVideo,
  stopVideo,
} from "./awake-video.js";
import { needsVideo, readDevice } from "./device.js";

/** Fenêtres pendant lesquelles on joue : tout nouveau plein écran s'ajoute ici. */
const PLAYING_WINDOWS = [
  ".song-view",
  ".free-window",
  "#svmod",
  "#gmod",
  ".full-score",
  ".training-window",
  ".live",
  ".practice",
  ".setlists-full-screen",
  ".ceilidh-full",
  ".filming",
].join(", ");
const RETRY_DELAY_MS = 400;
const RETURN_DELAY_MS = 250;
/** Une pause d'un instant (boucle, morceau suivant) ne rend pas la veille. */
const AUDIO_END_DELAY_MS = 1500;
const PLAYBACK = "playback";

const usesVideo = needsVideo(readDevice());
/** Ce qui demande l'écran allumé sans ouvrir de fenêtre : le métronome, une lecture. */
const holds = new Set();

let lock = null;
let isUpdating = false;
/** Un changement est arrivé pendant la mise à jour : il faut recommencer. */
let hasChanged = false;

const isPlaying = () =>
  holds.size > 0 ||
  Boolean(document.querySelector(PLAYING_WINDOWS)) ||
  listPlayingAudio().length > 0;

/** Pas de vidéo pendant un enregistrement : son démarrage toucherait au réglage du micro. */
const isNeeded = () =>
  document.visibilityState === "visible" &&
  (usesVideo ? isPlaying() && !isRecording() : isPlaying() || isRecording());

const isKept = () => (usesVideo ? isVideoPlaying() : Boolean(lock));

/** Allume ou laisse s'éteindre l'écran, selon ce qui est affiché. */
async function update() {
  if (isUpdating) {
    hasChanged = true;
    return;
  }
  isUpdating = true;
  if (isNeeded()) await keepScreenOn();
  else release();
  isUpdating = false;
  if (!hasChanged) return;
  hasChanged = false;
  update();
}

async function keepScreenOn() {
  if (usesVideo) await playVideo();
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

// Partitions : prévenu avant le premier son, car la vidéo couperait un son déjà lancé.
onPlaybackChange((isStarted) => holdScreen(PLAYBACK, isStarted));
// Enregistrements : ces événements ne remontent pas, on les prend à la descente.
document.addEventListener("play", update, true);
document.addEventListener("pause", () => setTimeout(update, AUDIO_END_DELAY_MS), true);

document.addEventListener("visibilitychange", () => setTimeout(update, RETURN_DELAY_MS));
const correct = () => {
  if (isNeeded() !== isKept()) update();
};
new MutationObserver(correct).observe(document.body, { childList: true });
// Un verrou refusé une première fois est redemandé au toucher suivant.
document.addEventListener("click", correct, true);
if (usesVideo) {
  // Un clic simulé par l'appli ne donne pas le droit de lancer la vidéo : on attend un vrai toucher.
  const prepare = (event) => event.isTrusted && prepareVideo();
  document.addEventListener("click", prepare, true);
}
