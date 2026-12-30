/**
 * Réglages du plein écran, communs à toutes les partitions et repris par l'impression.
 *
 * Noms gardés sur l'appareil : `mp` mesures par ligne (`auto` ou un nombre), `sz` taille des notes,
 * `sp` espace entre les lignes, `bg` fond, `hd` titre affiché, `ch` accords affichés,
 * `dg` diagrammes d'accords (n : aucun, t : en haut, s : sur la partition).
 */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const KEY = "tc_fsv";
const SIZES = [0.8, 1, 1.25, 1.55];
const NORMAL_SIZE = 1;

export const DEFAULT_SETTINGS = {
  sz: 1,
  mp: "auto",
  sp: "n",
  bg: "p",
  hd: true,
  ch: true,
  dg: "n",
};

export const readSettings = () => ({ ...DEFAULT_SETTINGS, ...readSetting(KEY, {}) });
export const writeSettings = (settings) => writeSetting(KEY, settings);

/** `text` : valeur écrite sur le bouton ; les tailles et les mesures sont des nombres. */
export const readChoice = (name, text) =>
  name === "sz" || (name === "mp" && text !== "auto") ? Number(text) : text;

/** `step` : 1 pour agrandir, -1 pour réduire. */
export function changeSize({ sz }, step) {
  const current = SIZES.includes(sz) ? SIZES.indexOf(sz) : SIZES.indexOf(NORMAL_SIZE);
  return SIZES[Math.max(0, Math.min(SIZES.length - 1, current + step))];
}
