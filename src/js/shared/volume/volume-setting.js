/** Volume des enregistrements, commun à tous les lecteurs de cet appareil : 1 est le son d'origine. */
import { readSetting, writeSetting } from "../storage.js";

const KEY = "tc_dpvol";
export const LOUDEST = 2;
const NORMAL = 1;

const clamp = (volume) => Math.max(0, Math.min(LOUDEST, volume));

export function getVolume() {
  const volume = readSetting(KEY, NORMAL);
  return Number.isFinite(volume) ? clamp(volume) : NORMAL;
}
export const saveVolume = (volume) => writeSetting(KEY, clamp(volume));
