/**
 * Lecteur d'un enregistrement : lecture, section A–B, vitesse, hauteur, volume.
 *
 * `createPlayer` dessine le lecteur ; `player.use(son)` le met en marche. Le son peut changer en
 * route (d'abord l'élément audio, prêt tout de suite, puis le son chargé en mémoire).
 */
import { notify } from "../../../bridges/common.js";
import { getPeaks } from "../audio/peaks.js";
import { formatDuration } from "../format.js";
import { setCurrentPlayer } from "./current.js";
import { getActiveLoop, mountLoopControls, showLoop } from "./loop-controls.js";
import {
  applySettings,
  getBaseGain,
  getDisplayGain,
  mountSoundSettings,
} from "./sound-settings.js";
import { preparePlaybackSession } from "./sound/audio-session.js";
import { ElementSound, resetElementSound } from "./sound/element-sound.js";
import { useStateFor, zoom } from "./state.js";
import { render } from "./templates.js";
import { drawWaveform, readPeakLevels, readSampleLevels } from "./waveform/drawing.js";
import { mountGestures } from "./waveform/gestures.js";
import { changeZoom, getView } from "./waveform/view.js";

const SKIP_SECONDS = 5;
const RESTART_INTERVAL_MS = 5000;

let restartedAt = 0;

export function createPlayer(recording) {
  useStateFor(recording.id);
  const { refs } = render("player");
  const player = {
    recording,
    refs,
    panel: refs.panel,
    sound: null,
    peaks: null,
    baseGain: 1,
    isScrolling: false,
    get duration() {
      return this.sound?.duration || recording.dur || 1;
    },
    getView: () => getPlayerView(player),
    refresh: () => refresh(player),
    use: (sound) => useSound(player, sound),
    play: () => play(player),
    toggle: () => toggle(player),
    skip: (seconds) => skip(player, seconds),
  };
  refs.name.textContent = recording.name;
  refs.time.textContent = formatTime(0, recording.dur);
  mountTransport(player);
  mountLoopControls(player);
  mountSoundSettings(player);
  mountZoom(player);
  mountGestures(refs.canvas, player);
  showLoop(refs);
  return player;
}

/** Le lecteur doit déjà être dans la page. */
function useSound(player, sound) {
  const isFirst = !player.sound;
  if (!isFirst) Object.assign(player.sound, { onStateChange() {}, onPreparing() {} });
  player.sound = sound;
  sound.onStateChange = () => showState(player);
  sound.onPreparing = (part) => showPreparing(player.refs.preparing, part);
  setCurrentPlayer(player);
  applySettings(player);
  showState(player);
  if (!isFirst) return;
  loadWaveform(player);
  runEveryFrame(player);
}

function runEveryFrame(player) {
  const step = () => {
    if (!player.panel.isConnected) return;
    player.sound.setLoop(getActiveLoop(player.duration));
    player.sound.update();
    refreshTime(player);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Lecture
function mountTransport(player) {
  const { play: playButton, toStart, back, forward } = player.refs;
  playButton.addEventListener("click", player.toggle);
  back.addEventListener("click", () => player.skip(-SKIP_SECONDS));
  forward.addEventListener("click", () => player.skip(SKIP_SECONDS));
  toStart.addEventListener("click", () => {
    if (player.sound) player.sound.currentTime = getActiveLoop(player.duration)?.start || 0;
  });
}

function toggle(player) {
  if (!player.sound) return;
  if (player.sound.isPaused) player.play();
  else player.sound.pause();
}

function skip({ sound, duration }, seconds) {
  if (!sound) return;
  sound.currentTime = Math.max(0, Math.min(duration, sound.currentTime + seconds));
}

async function play(player) {
  preparePlaybackSession();
  const { sound } = player;
  const loop = getActiveLoop(player.duration);
  const isOutside = loop && (sound.currentTime < loop.start || sound.currentTime >= loop.end);
  if (isOutside) sound.currentTime = loop.start;
  const isAwake = await sound.wakeUp();
  if (!isAwake && sound instanceof ElementSound && canRestart()) restart(player);
  else sound.play();
}

const canRestart = () => Date.now() - restartedAt > RESTART_INTERVAL_MS;

/** Son bloqué par l'iPhone après une interruption : on repart avec un élément audio neuf. */
function restart(player) {
  restartedAt = Date.now();
  const time = player.sound.currentTime;
  resetElementSound();
  player.use(new ElementSound(player.recording));
  player.sound.currentTime = time;
  notify("Son relancé : touche ▶ encore une fois.");
}

function showState({ refs, sound }) {
  refs.play.textContent = sound.isPaused ? "▶" : "⏸\uFE0E";
  refs.play.setAttribute("aria-label", sound.isPaused ? "Lecture" : "Pause");
}

const formatTime = (time, duration) => `${formatDuration(time)} / ${formatDuration(duration)}`;

function showPreparing(element, part) {
  element.hidden = part === null;
  if (part === null) return;
  const percent = Math.round(part * 100);
  element.textContent = `⏳ Préparation de la vitesse / hauteur… ${percent} %`;
}

// Forme d'onde
async function loadWaveform(player) {
  const { message } = player.refs;
  try {
    const { peaks, loudness } = await getPeaks(player.recording, (partial, part) => {
      player.peaks = partial;
      message.textContent = `Forme d’onde… ${Math.round(part * 100)} %`;
    });
    player.peaks = peaks;
    player.baseGain = getBaseGain(loudness);
    applySettings(player);
    message.remove();
  } catch (error) {
    message.textContent = `Forme d’onde indisponible (${error?.message || "erreur"})`;
    message.classList.add("error");
  }
}

function getPlayerView({ sound, duration, isScrolling }) {
  const isFollowing = Boolean(sound) && !sound.isPaused && !isScrolling;
  return getView({ duration, time: sound?.currentTime || 0, isFollowing });
}

function refresh(player) {
  showLoop(player.refs);
  refreshTime(player);
}

function refreshTime(player) {
  const { sound, refs, duration, peaks, baseGain } = player;
  if (!sound || !refs.canvas.clientWidth) {
    if (sound) refs.time.textContent = formatTime(sound.currentTime, duration);
    return;
  }
  const time = sound.currentTime;
  const view = player.getView();
  refs.time.textContent = formatTime(time, duration);
  const getLevels = (shown, barCount) => {
    if (sound.samples) return readSampleLevels(sound, getDisplayGain(baseGain), shown, barCount);
    return peaks && readPeakLevels(peaks, duration, shown, barCount);
  };
  drawWaveform(refs.canvas, { duration, time, view, getLevels });
  showZoom(player, view);
}

function mountZoom(player) {
  const { zoomIn, zoomOut, scroll } = player.refs;
  const zoomBy = (ratio) => {
    if (!player.sound) return;
    changeZoom(ratio, { duration: player.duration, time: player.sound.currentTime });
    refreshTime(player);
  };
  zoomIn.addEventListener("click", () => zoomBy(2));
  zoomOut.addEventListener("click", () => zoomBy(0.5));
  scroll.addEventListener("input", () => {
    player.isScrolling = true;
    zoom.start = Number(scroll.value);
    refreshTime(player);
  });
  scroll.addEventListener("change", () => {
    player.isScrolling = false;
  });
}

function showZoom({ refs, duration, isScrolling }, view) {
  const { scroll, zoomLabel } = refs;
  const isZoomed = zoom.factor > 1;
  zoomLabel.textContent = isZoomed ? `×${zoom.factor}` : "";
  scroll.hidden = !isZoomed;
  if (!isZoomed || isScrolling) return;
  scroll.max = String(Math.max(0, duration - view.length));
  scroll.step = String(Math.max(0.01, view.length / 100));
  scroll.value = String(view.start);
}
