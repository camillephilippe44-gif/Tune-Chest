/**
 * Réponses données en écoutant les morceaux qui manquent, gardées sur l'appareil jusqu'à l'ajout :
 * `{ [ligne]: { known, pick, query } }`. `pick` : l'air choisi ; `query` : autre titre cherché.
 */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const KEY = "tc_klk";

export const getAnswer = (id) => readSetting(KEY, {})[id] || {};

export function saveAnswer(id, changes) {
  const answers = readSetting(KEY, {});
  writeSetting(KEY, { ...answers, [id]: { ...answers[id], ...changes } });
}
export function forgetAnswers(ids) {
  const answers = Object.entries(readSetting(KEY, {})).filter(([id]) => !ids.includes(id));
  writeSetting(KEY, Object.fromEntries(answers));
}
