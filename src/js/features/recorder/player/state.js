/**
 * Ce que chaque lecteur garde tant que l'appli est ouverte, par enregistrement : réglages du son,
 * section A–B, zoom et place de la lecture. Plusieurs lecteurs peuvent être ouverts à la fois.
 */
export const NORMAL_SETTINGS = { speed: 1, semitones: 0, cents: 0, volume: 1 };
const NO_LOOP = { start: null, end: null, isOn: false };

const states = new Map();

/**
 * `loop` : section A–B, en secondes. `zoom` : partie visible de la forme d'onde, `factor` 1 pour
 * tout voir, `start` en secondes. `time` : place de la lecture quand le son n'est pas chargé.
 */
export const createState = () => ({
  settings: { ...NORMAL_SETTINGS },
  loop: { ...NO_LOOP },
  zoom: { factor: 1, start: 0 },
  time: 0,
});

export function getState(recordingId) {
  if (!states.has(recordingId)) states.set(recordingId, createState());
  return states.get(recordingId);
}
/** Après une coupe, les secondes ne sont plus les mêmes. */
export const forgetState = (recordingId) => states.delete(recordingId);

const SEMITONES = 12;
const CENTS = 100;
/** Hauteur choisie, en rapport de fréquence. */
export const getPitch = ({ semitones, cents }) => 2 ** ((semitones + cents / CENTS) / SEMITONES);

export const clearLoop = (loop) => Object.assign(loop, NO_LOOP);
export const hasStart = ({ start }) => start !== null;
export const hasEnd = ({ end }) => end !== null;
export const isLoopComplete = (loop) => hasStart(loop) && hasEnd(loop);
