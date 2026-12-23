/** Sortie du son : volume (jusqu'à 200 %), fondu, puis un limiteur qui évite la saturation. */
const LIMITER = { threshold: -4, knee: 2, ratio: 20, attack: 0.002, release: 0.12 };
const RESUME_TIMEOUT_MS = 600;

export function createContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  return new AudioContext();
}

/** Rend `{ context, input: volume, fade }`. */
export function createOutput(context) {
  const input = context.createGain();
  const fade = context.createGain();
  const limiter = context.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name].value = value;
  input.connect(fade);
  fade.connect(limiter);
  limiter.connect(context.destination);
  return { context, input, fade };
}

/** Change un volume en douceur, sans claquement. */
export function rampGain({ gain }, value, milliseconds, { currentTime }) {
  gain.cancelScheduledValues(currentTime);
  gain.setValueAtTime(gain.value, currentTime);
  gain.linearRampToValueAtTime(value, currentTime + milliseconds / 1000);
}

/** Réveille la sortie. Rend `false` si l'iPhone la garde bloquée (après un appel, par exemple). */
export async function wakeUp(context) {
  if (context.state === "running") return true;
  const timeout = new Promise((resolve) => setTimeout(resolve, RESUME_TIMEOUT_MS));
  await Promise.race([context.resume(), timeout]).catch(() => {});
  return context.state === "running";
}
