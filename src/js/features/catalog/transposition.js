/** Crée une copie transposée d'un morceau. */
import { addOptions } from "../../shared/dom.js";
import { getTunes, normalizeTitle, notify, toast } from "../../bridges/common.js";
import { parseTune } from "../../bridges/tune.js";
import { writeKeys } from "../../shared/music/abc-fields.js";
import { TONICS, transposeAbc, transposeKeyName } from "../../shared/music/transpose-abc.js";
import { closePanel } from "./card-state.js";
import { describeInterval, splitKey } from "./keys.js";
import { saveAndRedraw } from "./redraw.js";
import { render } from "./templates.js";

const NOTE_NAMES = {
  C: "Do",
  "C#": "Do#",
  Db: "Réb",
  D: "Ré",
  Eb: "Mib",
  E: "Mi",
  F: "Fa",
  "F#": "Fa#",
  Gb: "Solb",
  G: "Sol",
  Ab: "Lab",
  A: "La",
  Bb: "Sib",
  B: "Si",
};
const INTERVALS = Array.from({ length: 12 }, (_, index) => index + 1);

export function createTransposition(tune) {
  const { content, refs } = render("transposition");
  const { tonic: current } = splitKey(tune.key);
  addGroupOptions(
    refs.tonics,
    TONICS.filter((tonic) => tonic !== current).map((tonic) => ({
      value: `t:${tonic}`,
      label: `${tonic} (${NOTE_NAMES[tonic]})`,
    })),
  );
  const toOption = (interval) => ({ value: `s:${interval}`, label: describeInterval(interval) });
  addGroupOptions(refs.up, INTERVALS.map(toOption));
  addGroupOptions(
    refs.down,
    INTERVALS.map((interval) => toOption(-interval)),
  );
  refs.confirm.addEventListener("click", () => addTransposedCopy(tune, refs.target.value));
  return content;
}

const addGroupOptions = (group, options) =>
  group.append(...options.map(({ value, label }) => new Option(label, value)));

/** `target` : « t:D » (vers Ré) ou « s:-2 » (deux demi-tons plus bas). */
function addTransposedCopy(tune, target) {
  const [kind, value] = target.split(":");
  if (!kind) {
    notify("Choisis la tonalité.");
    return;
  }
  let copy;
  let transposed;
  try {
    const goal = kind === "t" ? { tonic: value } : { semi: Number(value) };
    transposed = transposeAbc(tune.abc, goal, tune.key);
    copy = parseTune(transposed.abc);
  } catch (error) {
    notify(error.message);
    return;
  }
  if (!copy) {
    notify("Transposition impossible.");
    return;
  }
  if (getTunes().some((other) => isSameInSameKey(other, tune, copy.key))) {
    notify(`Ce morceau existe déjà en ${copy.key}.`);
    return;
  }
  copyDetails(tune, copy);
  copyParts(tune, copy, transposed.s);
  getTunes().push(copy);
  closePanel("transpose");
  saveAndRedraw();
  toast("Morceau transposé ajouté", `${copy.title} · ${copy.key}`);
}

const isSameInSameKey = (other, tune, key) =>
  Boolean(other.abc) &&
  normalizeTitle(other.title) === normalizeTitle(tune.title) &&
  other.key === key &&
  other.rhythm === tune.rhythm;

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
  if (tune.src === undefined) delete copy.src;
}

/** Parties et mesures corrigées à la main, et tonalité de chaque partie. */
function copyParts({ parts, bars, pk: partKeys }, copy, semitones) {
  if (parts) copy.parts = parts;
  if (bars) copy.bars = bars;
  if (partKeys) copy.pk = partKeys.map((key) => key && transposeKeyName(key, semitones));
  writeKeys(copy);
}
