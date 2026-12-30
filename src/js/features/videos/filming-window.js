/** Fenêtre pour filmer : ce que voit la caméra, un gros bouton, la durée. */
import { notify } from "../../bridges/common.js";
import { isSoundRecording, releaseMicrophone, stopSounds } from "../../bridges/videos.js";
import { formatDuration } from "../../shared/media-format.js";
import { allowPlayback } from "../../shared/playback/audio-session.js";
import {
  BACK,
  closeCamera,
  FRONT,
  getVideoSize,
  hasSound,
  openCamera,
  startFilming,
} from "./camera.js";
import { createPreview } from "./preview.js";
import { describeSize, rememberCamera } from "./quality.js";
import { render } from "./templates.js";

const REFUSED =
  "Caméra ou micro refusé. Autorise-les dans les réglages du téléphone, puis réessaie.";
const NOT_FOUND = "Pas de caméra sur cet appareil. Tu peux importer une vidéo.";
const SOUND_FIRST = "Un enregistrement est en cours : arrête-le avant de filmer.";
const NO_IMAGE = "L’image ne s’affiche pas : touche l’écran, ou change de caméra avec 🔄.";
const TICK_MS = 500;

let isOpen = false;
let current = null;
export const isFilming = () => Boolean(current);

/** `onFilmed({ blob, dur, mime })` : appelée quand le film est terminé. */
export async function openFilmingWindow(onFilmed) {
  if (isOpen) return;
  if (isSoundRecording()) {
    notify(SOUND_FIRST);
    return;
  }
  isOpen = true;
  stopSounds();
  releaseMicrophone();
  const { refs } = render("filming");
  let side = BACK;
  let stream = null;
  let timer = null;
  const preview = createPreview(refs.preview, () => notify(NO_IMAGE));
  document.body.append(refs.window);

  /** La fenêtre a pu être fermée pendant la question du téléphone. */
  async function showCamera() {
    refs.record.disabled = true;
    closeCamera(stream);
    const opened = await openCamera(side);
    if (!isOpen) {
      closeCamera(opened);
      return;
    }
    stream = opened;
    preview.show(stream);
    refs.preview.classList.toggle("is-mirrored", side === FRONT);
    refs.time.textContent = describeSize(getVideoSize(stream));
    showSound();
    for (const track of stream.getAudioTracks()) {
      for (const change of ["mute", "unmute", "ended"]) track.addEventListener(change, showSound);
    }
    if (side === BACK) rememberCamera(stream.getVideoTracks()[0]);
    refs.record.disabled = false;
  }
  const showSound = () => (refs.silent.hidden = hasSound(stream));
  function start() {
    current = startFilming(stream, finish);
    refs.window.classList.add("is-filming");
    refs.record.ariaLabel = refs.record.title = "Arrêter et garder";
    refs.turn.hidden = true;
    timer = setInterval(showTime, TICK_MS);
    showTime();
  }
  const showTime = () => (refs.time.textContent = formatDuration(current.getSeconds()));
  function finish(film) {
    close();
    if (film.blob.size) onFilmed(film);
    else notify("Rien n’a été filmé.");
  }
  /** Rien n'est perdu si on quitte l'appli ou si on ferme en filmant : ce qui est pris est gardé. */
  const stopWhenHidden = () => document.hidden && current?.stop();
  const leave = () => (current ? current.stop() : close());
  const leaveByKey = (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    leave();
  };
  function close() {
    isOpen = false;
    current = null;
    clearInterval(timer);
    preview.close();
    closeCamera(stream);
    // Sinon le film qu’on vient de prendre sortirait tout bas.
    allowPlayback();
    document.removeEventListener("visibilitychange", stopWhenHidden);
    removeEventListener("keydown", leaveByKey, true);
    refs.window.remove();
  }

  refs.record.addEventListener("click", () => (current ? current.stop() : start()));
  refs.close.addEventListener("click", leave);
  refs.turn.addEventListener("click", () => {
    side = side === BACK ? FRONT : BACK;
    showCamera().catch(fail);
  });
  document.addEventListener("visibilitychange", stopWhenHidden);
  addEventListener("keydown", leaveByKey, true);
  function fail(error) {
    console.warn("Caméra", error);
    close();
    notify(error.name === "NotAllowedError" ? REFUSED : NOT_FOUND);
  }
  await showCamera().catch(fail);
}
