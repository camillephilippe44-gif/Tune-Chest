/** Réglages du lecteur, gardés d'un enregistrement à l'autre tant que l'appli est ouverte. */
export const NORMAL_SETTINGS = { speed: 1, semitones: 0, cents: 0, volume: 1 };
export const settings = { ...NORMAL_SETTINGS };

const SEMITONES = 12;
const CENTS = 100;
/** Hauteur choisie, en rapport de fréquence. */
export const getPitch = () => 2 ** ((settings.semitones + settings.cents / CENTS) / SEMITONES);

const NO_LOOP = { start: null, end: null, isOn: false };
/** Section A–B, en secondes. */
export const loop = { ...NO_LOOP };
export const clearLoop = () => Object.assign(loop, NO_LOOP);
export const hasStart = () => loop.start !== null;
export const hasEnd = () => loop.end !== null;
export const isLoopComplete = () => hasStart() && hasEnd();

/** Partie visible de la forme d'onde : `factor` 1 pour tout voir, `start` en secondes. */
export const zoom = { factor: 1, start: 0 };

let recordingId = null;
/** La section et le zoom ne valent que pour un enregistrement. */
export function useStateFor(id) {
  if (recordingId === id) return;
  recordingId = id;
  clearLoop();
  Object.assign(zoom, { factor: 1, start: 0 });
}
