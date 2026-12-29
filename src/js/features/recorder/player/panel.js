/**
 * Lecteur d'un enregistrement : lecture, section A–B, vitesse, hauteur, volume.
 *
 * `createPlayer` dessine le lecteur ; `player.use(son)` le met en marche. Le son peut changer en
 * route (d'abord l'élément audio, prêt tout de suite, puis le son chargé en mémoire). Sans son, le
 * lecteur montre sa forme d'onde, où l'on peut déjà choisir sa place ou une section.
 */
import { notify, stopPlayback } from "../../../bridges/common.js";
import { holdScreen } from "../../../bridges/scores.js";
import { createMiniTransport } from "../../../shared/mini-transport/mini-transport.js";
import { createVolumeBar } from "../../../shared/volume/volume-bar.js";
import { getPeaks } from "../audio/peaks.js";
import { formatDuration } from "../format.js";
import { getCurrentPlayer, setCurrentPlayer } from "./current.js";
import { getActiveLoop, mountLoopControls, showLoop } from "./loop-controls.js";
import {
  applySettings,
  getBaseGain,
  getDisplayGain,
  mountSoundSettings,
} from "./sound-settings.js";
import { preparePlaybackSession } from "./sound/audio-session.js";
import { ElementSound, resetElementSound } from "./sound/element-sound.js";
import { getState } from "./state.js";
import { render } from "./templates.js";
import { drawWaveform, readPeakLevels, readSampleLevels } from "./waveform/drawing.js";
import { mountGestures } from "./waveform/gestures.js";
import { changeZoom, getView } from "./waveform/view.js";

const SKIP_SECONDS = 5;
const RESTART_INTERVAL_MS = 5000;
/** Le temps de savoir si le son est vraiment parti, ou vraiment fini. */
const SCREEN_CHECK_MS = 1500;
const PLAYBACK = "recording";

let restartedAt = 0;

/** `wake(player)` : appelée quand on lance un lecteur sans son ; elle doit finir par `player.use`. */
export function createPlayer(recording, { wake = () => {} } = {}) {
  const { refs } = render("player");
  const player = {
    recording,
    refs,
    panel: refs.panel,
    state: getState(recording.id),
    sound: null,
    peaks: null,
    baseGain: 1,
    isScrolling: false,
    get duration() {
      return this.sound?.duration || recording.dur || 1;
    },
    get time() {
      return this.sound?.currentTime ?? this.state.time;
    },
    getView: () => getPlayerView(player),
    refresh: () => refresh(player),
    showWaveform: () => showWaveform(player),
    use: (sound) => useSound(player, sound),
    release: () => releaseSound(player),
    seek: (time) => seek(player, time),
    play: () => play(player),
    toggle: () => toggle(player, wake),
    skip: (seconds) => skip(player, seconds),
  };
  refs.name.textContent = recording.name;
  refs.time.textContent = formatTime(player.state.time, recording.dur);
  mountTransport(player);
  mountMini(player);
  mountLoopControls(player);
  mountSoundSettings(player);
  mountZoom(player);
  mountGestures(refs.canvas, player);
  showLoop(refs, player.state.loop);
  return player;
}

/** Le lecteur doit déjà être dans la page. */
function useSound(player, sound) {
  if (player.sound) ignoreSound(player.sound);
  player.sound = sound;
  sound.onStateChange = () => showState(player);
  // Déjà en lecture (liste redessinée) : il garde sa place.
  if (sound.isPaused) sound.currentTime = player.state.time;
  setCurrentPlayer(player);
  applySettings(player);
  showState(player);
  showWaveform(player);
  runEveryFrame(player, sound);
}

/** Un autre lecteur prend le son : celui-ci garde sa place et sa forme d'onde. */
function releaseSound(player) {
  const { sound } = player;
  if (!sound) return;
  player.state.time = sound.currentTime;
  sound.pause();
  ignoreSound(sound);
  player.sound = null;
  showState(player);
  refresh(player);
}

const ignoreSound = (sound) => Object.assign(sound, { onStateChange() {} });

function runEveryFrame(player, sound) {
  const step = () => {
    if (!player.panel.isConnected || player.sound !== sound) return;
    sound.setLoop(getActiveLoop(player.state.loop, player.duration));
    sound.update();
    player.state.time = sound.currentTime;
    refreshTime(player);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Lecture
function mountTransport(player) {
  const { play: playButton, toStart, back, forward, time } = player.refs;
  time.after(createVolumeBar(() => applySettings(player)));
  playButton.addEventListener("click", player.toggle);
  back.addEventListener("click", () => player.skip(-SKIP_SECONDS));
  forward.addEventListener("click", () => player.skip(SKIP_SECONDS));
  toStart.addEventListener("click", () => {
    player.seek(getActiveLoop(player.state.loop, player.duration)?.start || 0);
  });
}

/** Montré à la place du reste quand le lecteur du bas est condensé. */
function mountMini(player) {
  const volumeBar = createVolumeBar(() => applySettings(player));
  player.mini = createMiniTransport({ onToggle: player.toggle, onSeek: player.seek, volumeBar });
  player.refs.mini.append(player.mini.row);
}

function toggle(player, wake) {
  if (!player.sound) wake(player);
  else if (player.sound.isPaused) player.play();
  else player.sound.pause();
}

function seek(player, time) {
  if (player.sound) player.sound.currentTime = time;
  else player.state.time = time;
  refreshTime(player);
}

function skip(player, seconds) {
  player.seek(Math.max(0, Math.min(player.duration, player.time + seconds)));
}

async function play(player) {
  stopPlayback();
  preparePlaybackSession();
  // Avant le son : sur un vieil iPhone, garder l'écran allumé couperait un son déjà lancé.
  holdScreen(PLAYBACK, true);
  setTimeout(updateScreen, SCREEN_CHECK_MS);
  const { sound } = player;
  const loop = getActiveLoop(player.state.loop, player.duration);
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

/** L'écran reste allumé tant que le lecteur en cours joue. */
function updateScreen() {
  const sound = getCurrentPlayer()?.sound;
  holdScreen(PLAYBACK, Boolean(sound) && !sound.isPaused);
}

function showState(player) {
  const { refs, sound } = player;
  setTimeout(updateScreen, SCREEN_CHECK_MS);
  const isPlaying = Boolean(sound) && !sound.isPaused;
  refs.play.textContent = isPlaying ? "⏸\uFE0E" : "▶";
  refs.play.setAttribute("aria-label", isPlaying ? "Pause" : "Lecture");
  refreshTime(player);
}

const formatTime = (time, duration) => `${formatDuration(time)} / ${formatDuration(duration)}`;

// Forme d'onde
async function showWaveform(player) {
  refresh(player);
  if (player.isWaveformAsked) return;
  player.isWaveformAsked = true;
  const { message } = player.refs;
  try {
    const { peaks, loudness } = await getPeaks(player.recording, (partial, part) => {
      player.peaks = partial;
      message.textContent = `Forme d’onde… ${Math.round(part * 100)} %`;
      if (!player.sound) refreshTime(player);
    });
    player.peaks = peaks;
    player.baseGain = getBaseGain(loudness);
    applySettings(player);
    message.remove();
    refreshTime(player);
  } catch (error) {
    message.textContent = `Forme d’onde indisponible (${error?.message || "erreur"})`;
    message.classList.add("error");
  }
}

function getPlayerView({ sound, state, time, duration, isScrolling }) {
  const isFollowing = Boolean(sound) && !sound.isPaused && !isScrolling;
  return getView(state.zoom, { duration, time, isFollowing });
}

function refresh(player) {
  showLoop(player.refs, player.state.loop);
  refreshTime(player);
}

function refreshTime(player) {
  const { sound, refs, duration, time, peaks, baseGain } = player;
  refs.time.textContent = formatTime(time, duration);
  if (refs.mini.clientWidth) {
    player.mini.show({ time, duration, isPlaying: Boolean(sound) && !sound.isPaused });
  }
  if (!refs.canvas.clientWidth) return;
  const view = player.getView();
  const getLevels = (shown, barCount) => {
    if (sound?.samples) return readSampleLevels(sound, getDisplayGain(baseGain), shown, barCount);
    return peaks && readPeakLevels(peaks, duration, shown, barCount);
  };
  drawWaveform(refs.canvas, { duration, time, view, loop: player.state.loop, getLevels });
  showZoom(player, view);
}

function mountZoom(player) {
  const { zoomIn, zoomOut, scroll } = player.refs;
  const zoomBy = (ratio) => {
    changeZoom(player.state.zoom, ratio, player);
    refreshTime(player);
  };
  zoomIn.addEventListener("click", () => zoomBy(2));
  zoomOut.addEventListener("click", () => zoomBy(0.5));
  scroll.addEventListener("input", () => {
    player.isScrolling = true;
    player.state.zoom.start = Number(scroll.value);
    refreshTime(player);
  });
  scroll.addEventListener("change", () => {
    player.isScrolling = false;
  });
}

function showZoom({ refs, state: { zoom }, duration, isScrolling }, view) {
  const { scroll, zoomLabel } = refs;
  const isZoomed = zoom.factor > 1;
  zoomLabel.textContent = isZoomed ? `×${zoom.factor}` : "";
  scroll.hidden = !isZoomed;
  if (!isZoomed || isScrolling) return;
  scroll.max = String(Math.max(0, duration - view.length));
  scroll.step = String(Math.max(0.01, view.length / 100));
  scroll.value = String(view.start);
}
