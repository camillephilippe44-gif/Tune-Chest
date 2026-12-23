/**
 * Grilles d'un morceau : `tune.grid` (la préférée), puis `tune.galt` (les autres versions).
 *
 * Une grille faite automatiquement porte `src: "auto"` et `asig`, l'empreinte de la proposition ;
 * `ok` : la personne l'a gardée ; `from` : le musicien dont elle vient ; `priv` : elle est privée.
 */
import { SAME_CHORD } from "../../../shared/chord-timing.js";

export const listGrids = (tune) =>
  [tune.grid, ...(tune.galt || [])].filter((grid) => Array.isArray(grid?.m));

export function setGrids(tune, [favorite, ...others]) {
  if (favorite) tune.grid = favorite;
  else delete tune.grid;
  if (others.length) tune.galt = others;
  else delete tune.galt;
}

const isWritten = (chord) => Boolean(chord && String(chord).trim() && chord !== SAME_CHORD);
/** Vrai si au moins un accord y est écrit. */
export const isFilled = (grid) =>
  Boolean(
    Array.isArray(grid?.m) && grid.m.some((bar) => Array.isArray(bar) && bar.some(isWritten)),
  );
export const listFilledGrids = (tune) => listGrids(tune).filter(isFilled);
export const hasGrid = (tune) => listGrids(tune).some(isFilled);

/** Une grille sans aucun accord ne sert à rien. Rend `true` si le morceau a changé. */
export function removeEmptyGrids(tune) {
  if (!tune?.grid && !tune?.galt) return false;
  const filled = listFilledGrids(tune);
  const isClean = filled.length === listGrids(tune).length && (tune.grid || !tune.galt);
  if (isClean) return false;
  setGrids(tune, filled);
  return true;
}

/** Pour reconnaître deux grilles pareilles. */
export const getGridKey = (grid) =>
  JSON.stringify({ m: grid.m, k: grid.k || 4, rep: grid.rep || [], capo: grid.capo || 0 });
/** Empreinte des accords : change dès qu'on retouche la grille. */
export const getSignature = (grid) => JSON.stringify({ m: grid.m, rep: grid.rep || [] });

// Origine
/** `grid.src` d'une proposition automatique. */
export const AUTOMATIC_SOURCE = "auto";
export const BY_HAND = "man";
export const AUTOMATIC = "auto";
export const RETOUCHED = "mod";
export const KEPT = "val";

export function getOrigin(grid) {
  if (grid?.src !== AUTOMATIC_SOURCE) return BY_HAND;
  if (grid.asig && grid.asig !== getSignature(grid)) return RETOUCHED;
  return grid.ok ? KEPT : AUTOMATIC;
}
/** Une proposition automatique reste privée tant qu'elle n'est pas gardée. */
export const listPublicGrids = (tune) =>
  listGrids(tune).filter((grid) => getOrigin(grid) !== AUTOMATIC && !grid.priv);

/** Donne aux grilles la mesure (4/4, 6/8…) écrite dans la partition. */
export function applyMeter(tune) {
  const meter = /^M:\s*(\d+\/\d+)/m.exec(tune.abc || "")?.[1];
  if (!meter) return;
  for (const grid of listGrids(tune)) grid.ts = meter;
}
