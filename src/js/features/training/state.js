/** Réglages de l'entraînement, gardés d'un morceau à l'autre, et morceau en cours. */
import { readSetting, writeSetting } from "../../shared/storage.js";

const STORAGE_KEY = "tc_trn";
export const WHOLE_TUNE = "all";
export const LOOP = "loop";
export const CALL_AND_RESPONSE = "cr";

/** Tempos en pour cent du tempo choisi pour le morceau. */
export const training = {
  part: WHOLE_TUNE,
  mode: LOOP,
  /** Départ et arrivée. */
  t0: 60,
  t1: 100,
  /** Montée, tous les `ev` tours. */
  st: 5,
  ev: 2,
  /** Phrases : nombre de mesures, et combien de fois chacune. */
  ph: 2,
  rp: 1,
  ...readSetting(STORAGE_KEY, {}),
};
export function changeTraining(changes) {
  Object.assign(training, changes);
  writeSetting(STORAGE_KEY, training);
}

let openedId = null;
export const isOpen = (tune) => openedId === String(tune.id);
export function toggle(tune) {
  openedId = isOpen(tune) ? null : String(tune.id);
}
