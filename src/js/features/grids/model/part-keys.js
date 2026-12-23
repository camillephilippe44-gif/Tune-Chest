/** Tonalités d'un morceau : `tune.key` (« D maj »), et `tune.pk` pour les parties qui en changent. */
import { last } from "../../../shared/lists.js";

export const UNKNOWN_KEY = "?";
const DEFAULT_MODE = "maj";

/** `{ tonic, mode }` ; vides si la partie suit la première, ou si la tonalité est inconnue. */
export function getPartKey(tune, part) {
  const key = part === 0 ? tune.key : tune.pk?.[part];
  const [tonic = "", mode = ""] = (key || "").split(" ");
  return tonic === UNKNOWN_KEY ? { tonic: "", mode } : { tonic, mode };
}

export function setPartKey(tune, part, { tonic, mode }) {
  if (part === 0) {
    tune.key = tonic ? `${tonic} ${mode || DEFAULT_MODE}` : UNKNOWN_KEY;
    return;
  }
  const keys = [...(tune.pk || [])];
  while (keys.length <= part) keys.push("");
  const usualMode = getPartKey(tune, 0).mode || DEFAULT_MODE;
  keys[part] = tonic ? `${tonic} ${mode || usualMode}` : "";
  while (keys.length && !last(keys)) keys.pop();
  if (keys.length) tune.pk = keys;
  else delete tune.pk;
}
