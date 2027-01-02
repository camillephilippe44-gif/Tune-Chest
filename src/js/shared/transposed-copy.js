/** Copie d'un morceau dans une autre tonalité ou un autre mode, avec ce qu'on sait déjà de lui. */
import { parseTune } from "../bridges/tune.js";
import { copyData } from "./lists.js";
import { writeKeys } from "./music/abc-fields.js";
import { createChordChange } from "./music/change-chords.js";
import { parseKey } from "./music/keys.js";
import { transposeAbc, transposeKeyName } from "./music/transpose-abc.js";

/**
 * `goal` : `{ tonic: "G" }` ou `{ semi: 2 }`, et `mode: "dor"` pour en changer. Rend le morceau,
 * pas encore rangé dans le catalogue. Lance une erreur, à montrer, si c'est impossible.
 */
export function createTransposedCopy(tune, goal) {
  const transposed = transposeAbc(tune.abc, goal, tune.key);
  const copy = parseTune(transposed.abc);
  if (!copy) throw new Error("Transposition impossible.");
  copyDetails(tune, copy);
  copyParts(tune, copy, transposed.s);
  copyGrids(tune, copy, !transposed.s);
  return copy;
}

function copyDetails(tune, copy) {
  Object.assign(copy, {
    title: tune.title,
    rhythm: tune.rhythm !== "?" ? tune.rhythm : copy.rhythm,
    src: tune.src || copy.src,
    tsid: tune.tsid,
    pop: tune.pop || 0,
    diff: tune.diff || 0,
    sty: tune.sty || "",
    kl: tune.kl ? 1 : 0,
    comp: tune.comp || "",
  });
  if (tune.vs) copy.vs = tune.vs;
  if (tune.src === undefined) delete copy.src;
}

/** Parties et mesures corrigées à la main, et tonalité de chaque partie. */
function copyParts(tune, copy, semitones) {
  const { parts, bars, pk: partKeys } = tune;
  if (parts) copy.parts = parts;
  if (bars) copy.bars = bars;
  if (partKeys) copy.pk = partKeys.map((key) => movePartKey(key, copy, tune, semitones));
  writeKeys(copy);
}

/** La tonalité d'une partie suit la transposition ; celle du morceau change aussi de mode. */
function movePartKey(key, copy, tune, semitones) {
  if (!key) return key;
  return key === tune.key ? copy.key : transposeKeyName(key, semitones);
}

/** Les grilles en mesures suivent. Une proposition automatique sera refaite pour la copie. */
function copyGrids(tune, copy, keepsCapo) {
  if (!parseKey(tune.key) || !parseKey(copy.key)) return;
  const changeChord = createChordChange(tune.key, copy.key);
  const grids = [tune.grid, ...(tune.galt || [])]
    .filter((grid) => Array.isArray(grid?.m) && grid.src !== "auto")
    .map((grid) => changeGrid(grid, changeChord, keepsCapo));
  if (grids.length) [copy.grid] = grids;
  if (grids.length > 1) copy.galt = grids.slice(1);
}

/** Le capo allait avec l'ancienne note de départ. Les accords enregistrés sont ceux qu'on entend. */
function changeGrid(grid, changeChord, keepsCapo) {
  const copy = { ...copyData(grid), m: grid.m.map((bar) => bar?.map(changeChord)) };
  if (!keepsCapo) delete copy.capo;
  return copy;
}
