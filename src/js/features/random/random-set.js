/** Onglet Suite : tire une suite de morceaux, l'écoute et l'enregistre. */
import { addOptions, selectValue } from "../../shared/dom.js";
import {
  addSet,
  countSets,
  createTuneRow,
  findTune,
  getTempo,
  getTunes,
  handleTuneRowClick,
  normalizeTitle,
  notify,
  openingBars,
  playTunes,
  renderTuneRows,
  setTempo,
  stopPlayback,
  suggestSetName,
} from "../../bridges/common.js";
import { drawReplacement, drawSet } from "./draw.js";
import { render } from "./templates.js";

const SIZES = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const STOP_LABEL = "■ Stop";
const tools = { normalizeTitle, random: Math.random };

// Gardés tant que l'appli est ouverte, même si l'on change d'écran.
let tuneIds = [];
let options = {
  rhythm: "",
  size: 3,
  bars: "",
  level: 0,
  differentKeys: true,
  knownOnly: true,
};

export function mountRandomSet(refs, rhythms) {
  fillForm(refs, rhythms);
  const { setResult } = refs;
  const refresh = () => showResult(setResult);

  refs.drawSet.addEventListener("click", () => {
    options = readForm(refs);
    const tunes = drawSet(getTunes(), options, tools);
    tuneIds = tunes.map((tune) => tune.id);
    refresh();
    if (tunes.length < options.size) notify("Pas assez de morceaux pour ce rythme.");
  });
  setResult.addEventListener("input", (event) => {
    if (event.target.type === "range") setTempo(event.target.value);
  });
  setResult.addEventListener("click", (event) => {
    if (handleTuneRowClick(event, refresh)) return;
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.reroll) replaceTune(Number(button.dataset.reroll), refresh);
    else actions[button.dataset.action]?.(button);
  });
  refresh();
}

function fillForm(refs, rhythms) {
  const lengths = getTunes()
    .filter((tune) => tune.abc && tune.bars)
    .map((tune) => tune.bars);
  const bars = [...new Set(lengths)].sort((a, b) => a - b);

  addOptions(
    refs.rhythm,
    rhythms.map((rhythm) => ({ value: rhythm, label: rhythm })),
  );
  addOptions(
    refs.size,
    SIZES.map((size) => ({ value: size, label: `${size} morceaux` })),
  );
  addOptions(
    refs.bars,
    bars.map((count) => ({ value: count, label: `${count} mesures` })),
  );

  selectValue(refs.rhythm, options.rhythm || "reel");
  selectValue(refs.size, options.size);
  selectValue(refs.bars, options.bars);
  selectValue(refs.level, options.level);
  refs.differentKeys.checked = options.differentKeys;
  refs.knownOnly.checked = options.knownOnly;
}

function readForm(refs) {
  return {
    rhythm: refs.rhythm.value,
    size: Number(refs.size.value),
    bars: refs.bars.value,
    level: Number(refs.level.value),
    differentKeys: refs.differentKeys.checked,
    knownOnly: refs.knownOnly.checked,
  };
}

function showResult(container) {
  container.replaceChildren();
  tuneIds.forEach((id, index) => {
    const tune = findTune(id);
    if (tune) container.append(createNumberedRow(tune, index));
  });
  if (tuneIds.length) container.append(createActions());
  renderTuneRows(container);
}

function createNumberedRow(tune, index) {
  const { number } = render("tune-number").refs;
  const { button } = render("reroll").refs;
  number.textContent = `${index + 1}.`;
  button.dataset.reroll = index;
  return createTuneRow(tune, { before: number, after: button });
}

function createActions() {
  const { content, refs } = render("set-actions");
  const totalBars = tuneIds.reduce((sum, id) => sum + (findTune(id)?.bars || 0), 0);
  refs.total.textContent = `Total : ${totalBars} mesures`;
  refs.tempoValue.textContent = getTempo();
  refs.tempo.value = getTempo();
  return content;
}

function replaceTune(index, refresh) {
  const currentSet = tuneIds.map(findTune);
  const replacement = drawReplacement(getTunes(), currentSet, index, options, tools);
  if (!replacement) {
    notify("Pas d’autre choix.");
    return;
  }
  tuneIds[index] = replacement.id;
  refresh();
}

const drawnTunes = () => tuneIds.map(findTune).filter((tune) => tune?.abc);

const actions = {
  listen() {
    playTunes(drawnTunes().map((tune) => tune.abc));
  },

  /** Les 4 premières mesures de chaque morceau ; un second clic arrête (data-pl = « en lecture »). */
  openings(button) {
    if (button.dataset.pl === "1") {
      stopPlayback();
      return;
    }
    playTunes(drawnTunes().map(openingBars));
    button.textContent = STOP_LABEL;
    button.dataset.pl = "1";
  },

  stop() {
    stopPlayback();
  },

  save() {
    addSet({
      name: suggestSetName(tuneIds) || `Suite ${options.rhythm} ${countSets() + 1}`,
      ids: [...tuneIds],
      cat: options.rhythm,
      t: Date.now(),
    });
    notify("Suite enregistrée dans l’onglet Suites.");
  },
};
