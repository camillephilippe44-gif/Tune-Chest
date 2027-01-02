/** Fenêtre « ＋ Morceau » : choisir les morceaux d'une figure. */
import { isCeilidhTune } from "../../shared/ceilidh-tunes.js";
import { addOptions, openDialog, selectValue } from "../../shared/dom.js";
import { displayTitle, saveData, stopPlayback } from "../../bridges/common.js";
import { matchesQuery } from "../../bridges/tune.js";
import { playScores } from "./actions.js";
import { describeTune } from "./figure-card.js";
import { listGroupTunes, listTunesFor } from "./model/group-repertoires.js";
import { countFilledBars, usesAllTunes } from "./model/programs.js";
import { findOtherPlace } from "./model/repeats.js";
import { createWatch, mountOpening } from "./score-opening.js";
import { getOpenProgram, state } from "./state.js";
import { render } from "./templates.js";

const MAX_TUNES = 60;
const MAX_TIMES = 4;
const USUAL_TIMES = 3;
const USUAL_BARS = 32;
const ALL_KEYS = { value: "", label: "Toutes tonalités" };
const ALL_LENGTHS = { value: "", label: "Toutes mesures" };

/** `replaced` : morceau de la figure à remplacer ; sinon, le morceau choisi est ajouté. */
export function openPicker(figure, number, { onClose, replaced = null }) {
  document.querySelector(".ceilidh-picker")?.remove();
  const { refs } = render("picker");
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    onClose();
  });
  const watch = createWatch();
  refs.close.addEventListener("click", close);

  const draw = () => {
    const others = figure.items.filter((item) => item !== replaced);
    const remaining = figure.bars ? figure.bars - countFilledBars({ items: others }) : 0;
    const start = `Fig. ${number} · ${figure.r}`;
    refs.title.textContent = figure.bars ? `${start} · reste ${remaining} mes.` : start;
    const tunes = findTunes(figure, refs.search.value);
    fillChoices(refs, tunes);
    const shown = tunes
      .filter(({ key }) => !refs.key.value || key === refs.key.value)
      .filter(({ bars }) => !refs.bars.value || String(bars) === refs.bars.value)
      .sort((a, b) => compareTunes(a, b, remaining))
      .slice(0, MAX_TUNES);
    const add = (item) => {
      if (replaced) figure.items.splice(figure.items.indexOf(replaced), 1, item);
      else figure.items.push(item);
      saveData();
      if (replaced) close();
      else draw();
    };
    refs.list.replaceChildren(...shown.map((tune) => createRow(tune, remaining, { add, watch })));
    if (!shown.length) refs.list.append(createEmptyMessage(figure, refs.search.value));
    const title = refs.search.value.trim();
    if (title) refs.list.append(createTitleOnly(title, add));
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
  const { includesOthers } = state;
  return listTunesFor(figure, program, { includesOthers, isSearch: Boolean(query) }).filter(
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

function createRow(tune, remaining, { add, watch }) {
  const { content, refs } = render("picker-tune");
  const exactTimes = findExactTimes(tune, remaining);
  const closest = Math.max(1, Math.min(MAX_TIMES, Math.round(remaining / tune.bars)));
  const times = exactTimes || (remaining ? closest : USUAL_TIMES);
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(tune) + (exactTimes ? " · ✓ complète la figure" : "");
  refs.play.addEventListener("click", () => playScores(refs.play, [tune.abc]));
  mountOpening({ ...refs, holder: refs.extras }, tune, watch);
  refs.add.textContent = `＋ ×${times}`;
  refs.add.addEventListener("click", () => add({ id: tune.id, k: times }));
  return content;
}

/** Un morceau que l'on n'a pas : son titre seulement, pour ne pas bloquer le programme. */
function createTitleOnly(title, add) {
  const { content, refs } = render("picker-title");
  refs.add.textContent = `＋ « ${title} », sans partition`;
  refs.add.addEventListener("click", () => add({ t: title, k: USUAL_TIMES, m: USUAL_BARS }));
  return content;
}

function createEmptyMessage({ r: rhythm }, query) {
  const { content, refs } = render("picker-empty");
  refs.message.textContent = `Aucun morceau ${rhythm} à proposer, ou déjà dans le programme.`;
  const hasGroup = listGroupTunes(getOpenProgram()).length > 0;
  if (hasGroup)
    refs.hint.textContent = "Cherche un titre pour le prendre hors du répertoire du groupe.";
  if (query || (!hasGroup && canUseAll(query))) refs.hint.remove();
  return content;
}
