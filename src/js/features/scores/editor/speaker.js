/** Petit son joué quand une note est choisie, ajoutée ou déplacée. */
import { unlockSound } from "../../../shared/legacy-audio.js";

const PREVIEW_SECONDS = 0.35;
const ATTACK_SECONDS = 0.012;
const SILENCE = 0.0008;
const START_DELAY = 0.01;
const A4 = { midi: 69, frequency: 440 };
/** Sur iPhone, un contexte audio resté bloqué après ce délai est remplacé. */
const RESUME_TIMEOUT = 350;

const toFrequency = (midi) => A4.frequency * 2 ** ((midi - A4.midi) / 12);

export function createSpeaker() {
  let context = null;
  let isStuck = false;

  function close() {
    context?.close().catch(() => {});
    context = null;
    isStuck = false;
  }

  function getContext() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    if (isStuck || ["closed", "interrupted"].includes(context?.state)) close();
    context ??= new Context();
    unlockSound();
    if (context.state !== "running") resume(context);
    return context;
  }

  function resume(paused) {
    const markStuck = () => {
      if (paused === context && paused.state !== "running") isStuck = true;
    };
    paused.resume().catch(markStuck);
    setTimeout(markStuck, RESUME_TIMEOUT);
  }

  /** `midis` : notes jouées ensemble. */
  function play(midis, volume = 0.2) {
    if (!midis.length) return;
    try {
      const output = getContext();
      if (output) midis.forEach((midi) => playTone(output, midi, volume));
    } catch (error) {
      console.warn("Note impossible à jouer", error);
    }
  }
  return { play, close };
}

/** Un son principal, et le même à l'octave au-dessus. */
function playTone(context, midi, volume) {
  const start = context.currentTime + START_DELAY;
  const end = start + PREVIEW_SECONDS;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + ATTACK_SECONDS);
  gain.gain.exponentialRampToValueAtTime(SILENCE, end);
  gain.connect(context.destination);
  [
    { type: "triangle", frequency: toFrequency(midi) },
    { type: "sine", frequency: toFrequency(midi) * 2 },
  ].forEach(({ type, frequency }) => {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    oscillator.start(start);
    oscillator.stop(end + 0.05);
  });
}
