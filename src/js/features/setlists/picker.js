/** Fenêtre « Ajouter à la setlist » : suites et morceaux à cocher. */
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { addOptions, openDialog, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import {
  cleanSetName,
  displayTitle,
  findTune,
  getSets,
  getTunes,
  normalizeTitle,
  saveData,
} from "../../bridges/common.js";
import { categoryLabel, getSetCategory, getSetUid, rhythmColor } from "../../bridges/setlists.js";
import { SET, TUNE } from "./items.js";
import { render } from "./templates.js";
import { listRepertoires } from "../../shared/repertoires.js";

const MAX_TUNES = 150;
const NO_CONTEXT = "__none";
const LAST = 1e9;

export function openPicker(setlist, onClose) {
  const { refs } = render("picker");
  const close = openDialog(refs.dialog, onClose);
  const selected = { [SET]: [], [TUNE]: [] };
  let kind = SET;

  addOptions(
    refs.context,
    listRepertoires().map((name) => ({ value: name, label: name })),
  );
  refs.context.addEventListener("change", draw);
  refs.search.addEventListener("input", draw);
  refs.close.addEventListener("click", close);
  refs.showSets.addEventListener("click", () => showKind(SET));
  refs.showTunes.addEventListener("click", () => showKind(TUNE));
  refs.add.addEventListener("click", () => {
    setlist.items.push(...selected[SET].map(createSetItem), ...selected[TUNE].map(createTuneItem));
    saveData();
    close();
  });
  showKind(SET);
  showTotal();

  function showKind(newKind) {
    kind = newKind;
    refs.showSets.classList.toggle("p", kind === SET);
    refs.showTunes.classList.toggle("p", kind === TUNE);
    draw();
  }

  function draw() {
    const filter = { words: normalizeTitle(refs.search.value), context: refs.context.value };
    const choices = kind === SET ? listSetChoices(filter) : listTuneChoices(filter);
    refs.choices.replaceChildren(...choices.map(createChoice));
    refs.noResult.hidden = choices.length > 0;
  }

  function createChoice(choice) {
    const { content, refs: row } = render("choice");
    const isPresent = setlist.items.some(
      (item) => item.k === kind && String(kind === SET ? item.u : item.tid) === choice.id,
    );
    setCssVariables(row.choice, { "--rhythm": choice.color });
    row.choice.classList.toggle("setlists-present", isPresent);
    row.title.textContent = choice.title;
    row.tag.textContent = choice.tag;
    setTextOrRemove(row.key, choice.key);
    setTextOrRemove(row.details, choice.details);
    if (!isPresent) row.present.remove();
    row.checked.checked = selected[kind].includes(choice.id);
    row.checked.addEventListener("change", () => {
      const others = selected[kind].filter((id) => id !== choice.id);
      selected[kind] = row.checked.checked ? [...others, choice.id] : others;
      showTotal();
    });
    return content;
  }

  function showTotal() {
    refs.add.textContent = `Ajouter (${selected[SET].length + selected[TUNE].length})`;
  }
}

function createSetItem(uid) {
  const { name } = getSets().find((set) => set.uid === uid);
  return { k: SET, u: uid, n: name };
}
function createTuneItem(id) {
  const tune = findTune(id);
  return { k: TUNE, tid: String(tune.id), n: tune.title };
}

function matchesContext({ ctx: contexts = [] }, wanted) {
  if (!wanted) return true;
  return wanted === NO_CONTEXT ? !contexts?.length : contexts.includes(wanted);
}

/** Suites, par rythme puis par numéro puis par nom. La recherche regarde aussi leurs morceaux. */
function listSetChoices({ words, context }) {
  const label = (set) => categoryLabel(getSetCategory(set));
  const getTitles = (set) => set.ids.map((id) => findTune(id)?.title).filter(Boolean);
  const matches = (set) =>
    [set.name, ...getTitles(set)].some((title) => normalizeTitle(title).includes(words));
  return getSets()
    .filter((set) => !set.draft && matches(set) && matchesContext(set, context))
    .sort(
      (a, b) =>
        label(a).localeCompare(label(b)) ||
        (a.num || LAST) - (b.num || LAST) ||
        cleanSetName(a.name).localeCompare(cleanSetName(b.name)),
    )
    .map((set) => ({
      id: getSetUid(set),
      title: cleanSetName(set.name),
      tag: `${label(set)}${set.num ? ` n° ${set.num}` : ""}`,
      details: getTitles(set).join(" · "),
      color: rhythmColor(getSetCategory(set)),
    }));
}

/** Morceaux, par rythme puis par titre. */
function listTuneChoices({ words, context }) {
  return getTunes()
    .filter((tune) => normalizeTitle(tune.title).includes(words) && matchesContext(tune, context))
    .sort(
      (a, b) => String(a.rhythm).localeCompare(String(b.rhythm)) || a.title.localeCompare(b.title),
    )
    .slice(0, MAX_TUNES)
    .map((tune) => ({
      id: String(tune.id),
      title: displayTitle(tune.title),
      tag: tune.rhythm,
      key: getKeyLabel(tune),
      color: rhythmColor(tune.rhythm),
    }));
}
