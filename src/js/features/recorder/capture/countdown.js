/** Décompte avant l'enregistrement ; le micro se prépare pendant ce temps. */
import { openMicrophone } from "../../../shared/legacy-audio.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";

const KEY = "tc_dcd";
const SECOND_MS = 1000;
const START_DELAY_MS = 200;
const BEEP = { frequency: 880, lastFrequency: 1320, volume: 0.25, silence: 0.0001, seconds: 0.12 };

let remaining = 0;
let timer = 0;
let context = null;

/** Durée choisie, en secondes ; 0 sans décompte. */
export const getCountdownLength = () => Number(readSettingText(KEY) || 0);
export const setCountdownLength = (seconds) => writeSettingText(KEY, String(seconds));

export const getRemainingSeconds = () => remaining;

/** `onTick(secondes restantes)` à chaque seconde, puis `onEnd()`. */
export function startCountdown(seconds, onTick, onEnd) {
  openMicrophone().catch(() => {}); // Un refus sera signalé au moment d'enregistrer.
  clearInterval(timer);
  remaining = seconds;
  beep(BEEP.frequency);
  onTick(remaining);
  timer = setInterval(() => {
    remaining--;
    if (remaining > 0) {
      beep(BEEP.frequency);
      onTick(remaining);
      return;
    }
    cancelCountdown();
    beep(BEEP.lastFrequency);
    setTimeout(onEnd, START_DELAY_MS);
  }, SECOND_MS);
}

export function cancelCountdown() {
  clearInterval(timer);
  remaining = 0;
}

function beep(frequency) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    context ??= new AudioContext();
    context.resume();
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const { gain } = connectGain(oscillator);
    oscillator.frequency.value = frequency;
    gain.setValueAtTime(BEEP.silence, start);
    gain.exponentialRampToValueAtTime(BEEP.volume, start + 0.01);
    gain.exponentialRampToValueAtTime(BEEP.silence, start + BEEP.seconds);
    oscillator.start();
    oscillator.stop(start + BEEP.seconds + 0.02);
  } catch (error) {
    console.warn("Bip du décompte", error);
  }
}

function connectGain(oscillator) {
  const volume = context.createGain();
  oscillator.connect(volume);
  volume.connect(context.destination);
  return volume;
}
