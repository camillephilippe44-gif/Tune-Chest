/** Crée une copie d'un morceau avec une autre note de départ, un autre mode, ou les deux. */
import { addOptions } from "../../shared/dom.js";
import { getTunes, normalizeTitle, notify, toast } from "../../bridges/common.js";
import { createTransposedCopy } from "../../shared/transposed-copy.js";
import { TONICS } from "../../shared/music/transpose-abc.js";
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
/** Les quatre modes joués dans cette musique. */
const MODE_NAMES = { maj: "majeur", min: "mineur", dor: "dorien", mix: "mixolydien" };
const INTERVALS = Array.from({ length: 12 }, (_, index) => index + 1);

export function createTransposition(tune) {
  const { content, refs } = render("transposition");
  const { tonic: current, mode: currentMode } = splitKey(tune.key);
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
  const modes = Object.entries(MODE_NAMES).filter(([mode]) => mode !== currentMode);
  refs.mode.append(...modes.map(([mode, label]) => new Option(label, mode)));
  refs.confirm.addEventListener("click", () =>
    addTransposedCopy(tune, readGoal(refs.target.value, refs.mode.value)),
  );
  return content;
}

const addGroupOptions = (group, options) =>
  group.append(...options.map(({ value, label }) => new Option(label, value)));

/** `target` : « t:D » (vers Ré), « s:-2 » (deux demi-tons plus bas), ou rien. */
function readGoal(target, mode) {
  const [kind, value] = target.split(":");
  const goal = mode ? { mode } : {};
  if (kind === "t") goal.tonic = value;
  if (kind === "s") goal.semi = Number(value);
  return goal;
}

function addTransposedCopy(tune, goal) {
  if (!Object.keys(goal).length) {
    notify("Choisis une note de départ ou un mode.");
    return;
  }
  let copy;
  try {
    copy = createTransposedCopy(tune, goal);
  } catch (error) {
    notify(error.message);
    return;
  }
  if (getTunes().some((other) => isSameInSameKey(other, tune, copy.key))) {
    notify(`Ce morceau existe déjà en ${copy.key}.`);
    return;
  }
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
