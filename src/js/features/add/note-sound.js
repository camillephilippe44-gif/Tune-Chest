/** Son bref d'une touche du petit clavier. */

const DURATION_S = 0.35;
const VOLUME = 0.15;
const SILENCE = 0.001;
const CLOSE_DELAY_MS = 600;
const A4 = { pitch: 69, frequency: 440 };

export function playNote(pitch) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.value = A4.frequency * 2 ** ((pitch - A4.pitch) / 12);
    gain.gain.setValueAtTime(VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(SILENCE, now + DURATION_S);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(now + DURATION_S);
    setTimeout(() => context.close(), CLOSE_DELAY_MS);
  } catch (error) {
    console.warn("Son indisponible", error);
  }
}
