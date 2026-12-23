/**
 * Réglages d'impression, gardés sur l'appareil (`tc_sgpr`) : `or` orientation (`p`, `l`), `pg`
 * nombre de pages, `dz` taille en crans, `co` colonnes, `w` contenu (`p` paroles, `g` grille, `b`
 * les deux), et ce qui est imprimé : `ti` titre, `hd` infos, `ch` accords, `cl` couleurs.
 */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const STORAGE_KEY = "tc_sgpr";
const DEFAULTS = { or: "p", pg: 1, dz: 0, co: 1, w: "b", ch: true, hd: true, ti: true, cl: true };
export const LANDSCAPE = "l";
/** Page A4 sans ses marges, en pixels d'impression. */
const LONG_SIDE = 1030;
const SHORT_SIDE = 700;
const MAX_STEPS = 8;

const limitSteps = (steps) => Math.max(-MAX_STEPS, Math.min(MAX_STEPS, Number(steps) || 0));

export function readPrintOptions() {
  const { sz: _oldSize, ...saved } = readSetting(STORAGE_KEY, {});
  const options = { ...DEFAULTS, ...saved };
  return { ...options, pg: Number(options.pg) === 2 ? 2 : 1, dz: limitSteps(options.dz) };
}
export const savePrintOptions = (options) => writeSetting(STORAGE_KEY, options);

export function changeSize(options, step) {
  options.dz = limitSteps(options.dz + step);
}

export const getPageSize = ({ or: orientation }) =>
  orientation === LANDSCAPE
    ? { width: LONG_SIDE, height: SHORT_SIDE }
    : { width: SHORT_SIDE, height: LONG_SIDE };

/** Une page en colonnes a une hauteur fixe : le texte passe dans la colonne suivante. */
export const hasFixedHeight = ({ co: columns, pg: pages }) => columns > 1 && pages === 1;
