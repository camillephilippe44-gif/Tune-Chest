/**
 * Lecteur posé en bas de l'écran, pour un fichier joint à une fiche. Condensé au départ : lecture
 * et barre de lecture. « ⚙️ Réglages » montre tout le reste. js/features/link-player/ ferme ce lecteur aussi.
 */
import { followPanelSize } from "../../../shared/bottom-panel.js";
import { closeBottomPlayer } from "../../../bridges/recorder.js";
import { stopPlayback } from "../../../bridges/common.js";
import { getCurrentPlayer, pauseCurrentPlayer } from "./current.js";
import { createPlayer } from "./panel.js";
import {
  canBeBuffered,
  forgetBufferSound,
  isBufferReady,
  loadBufferSound,
  pauseBufferSound,
  unlockBufferSound,
} from "./sound/buffer-sound.js";
import { ElementSound, forgetElementFile } from "./sound/element-sound.js";
import { getState } from "./state.js";
import { render } from "./templates.js";

export function openBottomPlayer(recording, startsNow) {
  const { player } = showBottomPlayer(recording);
  // L'élément audio est prêt tout de suite : Safari ne lance le son que pendant le toucher.
  player.use(new ElementSound(recording));
  if (startsNow) player.play();
}

/** Un son déjà en mémoire, déplié pour ses réglages, à partir du moment écouté ailleurs. */
export async function openTemporary(recording, { time, isPlaying }) {
  getState(recording.id).time = time;
  const { player, setCompact } = showBottomPlayer(recording);
  setCompact(false);
  player.use(
    isBufferReady(recording) ? await loadBufferSound(recording) : new ElementSound(recording),
  );
  if (isPlaying) player.play();
}

function showBottomPlayer(recording) {
  closeBottomPlayer();
  stopPlayback();
  pauseBufferSound();
  const player = createPlayer(recording);
  const { panel } = render("bottom-player").refs;
  panel.dataset.rec = recording.id;
  panel.append(player.panel);
  document.body.append(panel);
  followPanelSize(panel);

  const { close, toggleSettings } = player.refs;
  close.addEventListener("click", closeBottomPlayer);
  const setCompact = (isCompact) => {
    panel.classList.toggle("compact", isCompact);
    toggleSettings.classList.toggle("p", !isCompact);
  };
  toggleSettings.addEventListener("click", () => {
    setCompact(!panel.classList.contains("compact"));
    if (!panel.classList.contains("compact")) improveSound(player);
  });
  return { player, setCompact };
}

/** À appeler avant d'enlever le lecteur : un son écouté sans être gardé quitte la mémoire. */
export function stopBottomPlayer() {
  const isTemporary = getCurrentPlayer()?.recording.isTemporary;
  pauseCurrentPlayer();
  if (isTemporary) forgetTemporarySound();
}

function forgetTemporarySound() {
  forgetElementFile();
  forgetBufferSound();
}

export const isOpenAtBottom = (id) => Boolean(document.querySelector(`#zply[data-rec="${id}"]`));

/** Charge le son en mémoire (boucles exactes, ralenti de qualité), sans couper la lecture. */
async function improveSound(player) {
  const { recording, refs, panel } = player;
  const isDone = player.isImproving || isBufferReady(recording);
  if (isDone || !canBeBuffered(recording)) return;
  player.isImproving = true;
  unlockBufferSound();
  refs.preparing.hidden = false;
  refs.preparing.textContent = "⏳ Préparation du lecteur…";
  const sound = await loadBufferSound(recording);
  refs.preparing.hidden = true;
  if (!sound) return;
  if (!panel.isConnected) {
    if (recording.isTemporary) forgetBufferSound();
    return;
  }
  const { currentTime, isPaused } = player.sound;
  player.sound.pause();
  player.use(sound);
  sound.currentTime = currentTime;
  if (!isPaused) player.play();
}
