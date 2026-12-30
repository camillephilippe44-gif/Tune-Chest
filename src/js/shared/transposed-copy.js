/** Copie d'un morceau dans une autre tonalité, avec ce qu'on sait déjà de lui. */
import { parseTune } from "../bridges/tune.js";
import { writeKeys } from "./music/abc-fields.js";
import { transposeAbc, transposeKeyName } from "./music/transpose-abc.js";

/**
 * `goal` : `{ tonic: "G" }` ou `{ semi: 2 }`. Rend le morceau, pas encore rangé dans le catalogue.
 * Lance une erreur, à montrer, si c'est impossible.
 */
export function createTransposedCopy(tune, goal) {
  const transposed = transposeAbc(tune.abc, goal, tune.key);
  const copy = parseTune(transposed.abc);
  if (!copy) throw new Error("Transposition impossible.");
  copyDetails(tune, copy);
  copyParts(tune, copy, transposed.s);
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
function copyParts({ parts, bars, pk: partKeys }, copy, semitones) {
  if (parts) copy.parts = parts;
  if (bars) copy.bars = bars;
  if (partKeys) copy.pk = partKeys.map((key) => key && transposeKeyName(key, semitones));
  writeKeys(copy);
}
