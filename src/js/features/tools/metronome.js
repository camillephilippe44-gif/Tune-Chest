/** Moteur du métronome : programme les clics un peu à l'avance, pour un tempo exact. */
import { preparePlayback } from "../../shared/legacy-audio.js";
import { settings } from "./metronome-settings.js";
import { createClicker } from "./metronome-sound.js";
import { MUTED, STRONG } from "./tempo.js";

const CHECK_INTERVAL_MS = 25;
const LOOKAHEAD_SECONDS = 0.12;
const START_DELAY_SECONDS = 0.08;
const PREVIEW_DELAY_SECONDS = 0.03;

let context = null;
let clicker = null;
let running = false;
let nextTime = 0;
let nextBeat = 0;
/** Temps déjà programmés, pas encore affichés : `{ time, beat }`. */
let pendingBeats = [];
let timer = 0;
let frame = 0;
let wakeLock = null;
let listeners = { onBeat() {}, onStateChange() {} };

/** `onBeat(temps)` à chaque battement, `onStateChange()` au départ et à l'arrêt. */
export function watchMetronome(newListeners) {
  listeners = newListeners;
}
export const isMetronomeRunning = () => running;
export const updateVolume = () => clicker?.updateVolume();

/** À appeler dans le geste de la personne : l'iPhone refuse le son autrement. */
export async function startMetronome() {
  preparePlayback();
  await resumeContext();
  running = true;
  nextBeat = 0;
  pendingBeats = [];
  nextTime = context.currentTime + START_DELAY_SECONDS;
  clearInterval(timer);
  timer = setInterval(scheduleBeats, CHECK_INTERVAL_MS);
  scheduleBeats();
  cancelAnimationFrame(frame);
  showBeats();
  listeners.onStateChange();
  keepScreenOn();
}

export function stopMetronome() {
  if (!context) return;
  running = false;
  clearInterval(timer);
  cancelAnimationFrame(frame);
  context.suspend().catch(() => {});
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  listeners.onStateChange();
}

/** Fait entendre un clic, pour régler le son métronome arrêté. */
export async function previewClick() {
  if (running) return;
  await resumeContext();
  clicker.click(context.currentTime + PREVIEW_DELAY_SECONDS, STRONG);
}

function resumeContext() {
  if (!context || context.state === "closed") {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context = new AudioContext();
    clicker = createClicker(context);
  }
  return context.resume().catch(() => {});
}

async function keepScreenOn() {
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (running) wakeLock = lock;
    else lock.release();
  } catch {
    // Appareil sans cette fonction, ou batterie faible : le métronome marche quand même.
  }
}

function scheduleBeats() {
  const { accents, tempo } = settings;
  while (nextTime < context.currentTime + LOOKAHEAD_SECONDS) {
    const accent = accents[nextBeat];
    if (accent !== MUTED) clicker.click(nextTime, accent);
    pendingBeats.push({ time: nextTime, beat: nextBeat });
    nextBeat = (nextBeat + 1) % accents.length;
    nextTime += 60 / tempo;
  }
}

/** Allume chaque temps au moment où on l'entend. */
function showBeats() {
  if (!running) return;
  while (pendingBeats[0]?.time <= context.currentTime) {
    listeners.onBeat(pendingBeats.shift().beat);
  }
  frame = requestAnimationFrame(showBeats);
}
