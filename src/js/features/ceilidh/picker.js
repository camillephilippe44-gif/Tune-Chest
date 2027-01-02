/** Fenêtre « ＋ Morceau » : choisir les morceaux d'une figure. */
import { isCeilidhTune } from "../../shared/ceilidh-tunes.js";
import { simplifyKey } from "../../core/tunes/simplify-key.js";
import { addOptions, openDialog, selectValue } from "../../shared/dom.js";
import { mountTuneChoice } from "../../bridges/band.js";
import {
  confirmAction,
  displayTitle,
  notify,
  saveData,
  stopPlayback,
} from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { chooseByEar } from "../../bridges/search.js";
import { matchesQuery } from "../../bridges/tune.js";
import { playScores } from "./play-scores.js";
import { describeTune } from "./figure-card.js";
import { recallGridCheck } from "./model/grid-check.js";
import { listGroupTunes, listTunesFor } from "./model/group-repertoires.js";
import { describeItem } from "./model/items.js";
import { countFilledBars, isSuspectOn, usesAllTunes } from "./model/programs.js";
import { addProposal, mustPropose } from "./model/review.js";
import { findOtherPlace } from "./model/repeats.js";
import { storeFound } from "./found-tune.js";
import { createWatch, mountOpening } from "../../shared/score-view/tune-opening.js";
import { getOpenProgram, state } from "./state.js";
import { render } from "./templates.js";

const MAX_TUNES = 60;
const TYPING_DELAY_MS = 250;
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

  const replacedKey = simplifyKey(replaced && describeItem(replaced)?.key);
  const getRemaining = () => {
    const others = figure.items.filter((item) => item !== replaced);
    return figure.bars ? figure.bars - countFilledBars({ items: others }) : 0;
  };
  const program = getOpenProgram();
  const isProposal = Boolean(replaced) && mustPropose(program);
  const add = (item) => {
    if (isProposal) propose(program, { figure, replaced, item });
    else if (replaced) figure.items.splice(figure.items.indexOf(replaced), 1, item);
    else figure.items.push(item);
    recallGridCheck(item);
    saveData();
    if (replaced) close();
    else draw();
  };
  const addFound = async (tune) => {
    if (!(await acceptsRhythm(figure, tune))) return;
    const stored = storeFound(tune);
    const length = stored.bars ? {} : { m: USUAL_BARS };
    add({ id: stored.id, k: chooseTimes(stored, getRemaining()).times, ...length });
  };
  const searchDatabases = mountTuneChoice(refs.databases, addFound);
  refs.listen.addEventListener("click", () => chooseByEar(addFound));

  const draw = () => {
    const remaining = getRemaining();
    const start = `Fig. ${number} · ${figure.r}`;
    refs.title.textContent = figure.bars ? `${start} · reste ${remaining} mes.` : start;
    drawPlace(refs.place, figure, replaced);
    const tunes = findTunes(figure, refs.search.value, Boolean(replaced));
    fillChoices(refs, tunes);
    const shown = tunes
      .filter(({ key }) => !refs.key.value || key === refs.key.value)
      .filter(({ bars }) => !refs.bars.value || String(bars) === refs.bars.value)
      .sort((a, b) => compareTunes(a, b, { remaining, key: replacedKey }))
      .slice(0, MAX_TUNES);
    const wanted = { remaining, key: replacedKey };
    refs.list.replaceChildren(...shown.map((tune) => createRow(tune, wanted, { add, watch })));
    if (!shown.length) refs.list.append(createEmptyMessage(figure, refs.search.value));
    const title = refs.search.value.trim();
    if (title) refs.list.append(createTitleOnly(title, add));
  };
  let timer = null;
  refs.search.addEventListener("input", () => {
    draw();
    clearTimeout(timer);
    timer = setTimeout(() => {
      refs.elsewhere.hidden = !refs.search.value.trim();
      searchDatabases(refs.search.value);
    }, TYPING_DELAY_MS);
  });
  refs.key.addEventListener("change", draw);
  refs.bars.addEventListener("change", draw);
  draw();
}

/** Un invité propose ; celui qui a créé le programme décidera. */
function propose(program, { figure, replaced, item }) {
  addProposal(program, { figure, replaced, item, pseudo: getMyPseudo() });
  notify("Remplacement proposé : celui qui a créé le programme choisira.");
}

/** En cherchant un titre, on le trouve même s'il n'est pas marqué « céilí ». */
const canUseAll = (query) => Boolean(query) || usesAllTunes(state.includesOthers);

/** Sans ceux qui sont déjà dans le programme : on ne joue pas deux fois un morceau. */
function findTunes(figure, query, isReplacing) {
  const program = getOpenProgram();
  // Pour remplacer, tous les airs possibles : ceux du groupe, puis les miens.
  const includesOthers = state.includesOthers || isReplacing;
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

const hasKey = (tune, key) => Boolean(key) && simplifyKey(tune.key) === key;

/** D'abord la tonalité remplacée, puis ceux qui finissent la figure, puis ceux marqués « céilí ». */
const compareTunes = (a, b, { remaining, key }) =>
  hasKey(b, key) - hasKey(a, key) ||
  Boolean(findExactTimes(b, remaining)) - Boolean(findExactTimes(a, remaining)) ||
  isCeilidhTune(b) - isCeilidhTune(a) ||
  a.title.localeCompare(b.title);

/** Nombre de tours à proposer ; `isExact` : la figure tombe juste. */
function chooseTimes(tune, remaining) {
  const exactTimes = findExactTimes(tune, remaining);
  const closest = Math.round(remaining / (tune.bars || USUAL_BARS));
  const usual = remaining ? Math.max(1, Math.min(MAX_TIMES, closest)) : USUAL_TIMES;
  return { times: exactTimes || usual, isExact: exactTimes > 0 };
}

function createRow(tune, { remaining, key }, { add, watch }) {
  const { content, refs } = render("picker-tune");
  const { times, isExact } = chooseTimes(tune, remaining);
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = [
    describeTune(tune),
    hasKey(tune, key) && "même tonalité",
    isExact && "✓ complète la figure",
  ]
    .filter(Boolean)
    .join(" · ");
  refs.play.addEventListener("click", () => playScores(refs.play, [tune.abc]));
  mountOpening({ ...refs, holder: refs.extras }, tune, watch);
  refs.add.textContent = `＋ ×${times}`;
  refs.add.addEventListener("click", () => add({ id: tune.id, k: times }));
  return content;
}

/** « Premier ×3 → Deuxième ×2 » : on voit si l'on choisit au début ou à la fin de la figure. */
function drawPlace(element, { items }, replaced) {
  const names = items.map((item) => {
    const { tune } = render(item === replaced ? "place-here" : "place-tune").refs;
    tune.textContent = `${displayTitle(describeItem(item)?.title || "?")} ×${item.k || 1}`;
    return tune;
  });
  if (names.length && !replaced) {
    const { tune } = render("place-here").refs;
    tune.textContent = "＋";
    names.push(tune);
  }
  element.replaceChildren(...names.flatMap((name, index) => (index ? [" → ", name] : [name])));
}

/** Un air d'un autre rythme porte souvent le même nom : on demande. */
async function acceptsRhythm({ r: rhythm }, tune) {
  if (!isSuspectOn(rhythm, tune.rhythm)) return true;
  const title = displayTitle(tune.title);
  return confirmAction(
    `« ${title} » est noté ${tune.rhythm}, figure en ${rhythm}. Le mettre quand même ?`,
  );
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
