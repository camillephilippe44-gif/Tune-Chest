/** Fenêtre « ＋ Morceau » : choisir les morceaux d'une figure. */
import { isCeilidhTune } from "../../shared/ceilidh-tunes.js";
import { addOptions, openDialog, selectValue } from "../../shared/dom.js";
import { displayTitle, saveData } from "../../bridges/common.js";
import { matchesQuery } from "../../bridges/tune.js";
import { describeTune } from "./figure-card.js";
import { countFilledBars, listPlayableTunes, usesAllTunes } from "./model/programs.js";
import { findOtherPlace } from "./model/repeats.js";
import { getOpenProgram, state } from "./state.js";
import { render } from "./templates.js";

const MAX_TUNES = 60;
const MAX_TIMES = 4;
const ALL_KEYS = { value: "", label: "Toutes tonalités" };
const ALL_LENGTHS = { value: "", label: "Toutes mesures" };

export function openPicker(figure, number, onClose) {
  document.querySelector(".ceilidh-picker")?.remove();
  const { refs } = render("picker");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);

  const draw = () => {
    const remaining = figure.bars - countFilledBars(figure);
    refs.title.textContent = `Fig. ${number} · ${figure.r} · reste ${remaining} mes.`;
    const tunes = findTunes(figure, refs.search.value);
    fillChoices(refs, tunes);
    const shown = tunes
      .filter(({ key }) => !refs.key.value || key === refs.key.value)
      .filter(({ bars }) => !refs.bars.value || String(bars) === refs.bars.value)
      .sort((a, b) => compareTunes(a, b, remaining))
      .slice(0, MAX_TUNES);
    const add = (tune, times) => {
      figure.items.push({ id: tune.id, k: times });
      saveData();
      draw();
    };
    refs.list.replaceChildren(...shown.map((tune) => createRow(tune, remaining, add)));
    if (!shown.length) refs.list.append(createEmptyMessage(figure, refs.search.value));
  };
  refs.search.addEventListener("input", draw);
  refs.key.addEventListener("change", draw);
  refs.bars.addEventListener("change", draw);
  draw();
}

/** En cherchant un titre, on le trouve même s'il n'est pas marqué « céilí ». */
const canUseAll = (query) => Boolean(query) || usesAllTunes(state.includesOthers);

/** Sans ceux qui sont déjà dans le programme : on ne joue pas deux fois un morceau. */
function findTunes(figure, query) {
  const program = getOpenProgram();
  return listPlayableTunes(figure, canUseAll(query)).filter(
    (tune) => (!query || matchesQuery(tune.title, query)) && !findOtherPlace(program, tune),
  );
}

function fillChoices({ key, bars }, tunes) {
  const keys = [...new Set(tunes.map((tune) => tune.key))].sort();
  const lengths = [...new Set(tunes.map((tune) => tune.bars))].sort((a, b) => a - b);
  fillSelect(key, [ALL_KEYS, ...keys.map((name) => ({ value: name, label: name }))]);
  fillSelect(bars, [
    ALL_LENGTHS,
    ...lengths.map((count) => ({ value: count, label: `${count} mesures` })),
  ]);
}
/** Garde le choix en place s'il existe encore. */
function fillSelect(select, options) {
  const { value } = select;
  select.replaceChildren();
  addOptions(select, options);
  selectValue(select, value);
}

/** Nombre de fois où jouer le morceau pour finir la figure juste ; 0 si c'est impossible. */
function findExactTimes({ bars }, remaining) {
  const times = remaining / bars;
  return Number.isInteger(times) && times >= 1 && times <= MAX_TIMES ? times : 0;
}

/** D'abord ceux qui finissent la figure, puis ceux marqués « céilí ». */
const compareTunes = (a, b, remaining) =>
  Boolean(findExactTimes(b, remaining)) - Boolean(findExactTimes(a, remaining)) ||
  isCeilidhTune(b) - isCeilidhTune(a) ||
  a.title.localeCompare(b.title);

function createRow(tune, remaining, add) {
  const { content, refs } = render("picker-tune");
  const exactTimes = findExactTimes(tune, remaining);
  const closest = Math.max(1, Math.min(MAX_TIMES, Math.round(remaining / tune.bars)));
  const times = exactTimes || closest;
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(tune) + (exactTimes ? " · ✓ complète la figure" : "");
  refs.add.textContent = `＋ ×${times}`;
  refs.add.addEventListener("click", () => add(tune, times));
  return content;
}

function createEmptyMessage({ r: rhythm }, query) {
  const { content, refs } = render("picker-empty");
  refs.message.textContent = `Aucun morceau ${rhythm} à proposer, ou déjà dans le programme.`;
  if (canUseAll(query)) refs.hint.remove();
  return content;
}
