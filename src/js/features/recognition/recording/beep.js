/** Bips du décompte. */
import { getAudioContext } from "../../../shared/legacy-audio.js";

const LEVEL = 0.25;
const SILENCE = 0.001;

export function beep(frequency, seconds) {
  try {
    const context = getAudioContext();
    const end = context.currentTime + seconds;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.frequency.value = frequency;
    volume.gain.value = LEVEL;
    volume.gain.exponentialRampToValueAtTime(SILENCE, end);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.start();
    oscillator.stop(end);
  } catch (error) {
    console.warn("Bip impossible", error);
  }
}
