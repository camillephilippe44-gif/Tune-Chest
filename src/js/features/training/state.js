/** Réglages de l'entraînement, gardés d'un morceau à l'autre. */
import { readSetting, writeSetting } from "../../shared/storage.js";

const STORAGE_KEY = "tc_trn";

export const training = {
  /** Combien de fois chaque morceau est joué, et si tout recommence à la fin. */
  times: 3,
  isLooping: false,
  /** Vitesse, en pour cent du tempo du rythme. */
  speed: 100,
  hasChords: true,
  /** De plus en plus vite : arrivée, et montée tous les `ev` tours. */
  isFaster: false,
  t1: 100,
  st: 5,
  ev: 2,
  /** Question-réponse : mesures d'une phrase, et combien de fois chacune. */
  hasPhrases: false,
  ph: 2,
  rp: 1,
  ...readSetting(STORAGE_KEY, {}),
};
export function changeTraining(changes) {
  Object.assign(training, changes);
  writeSetting(STORAGE_KEY, training);
}
