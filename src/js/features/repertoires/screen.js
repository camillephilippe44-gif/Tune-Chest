/** Onglet Répertoires : ce que contient le répertoire choisi. */
import { addOptions } from "../../shared/dom.js";
import {
  createTuneRow,
  findTune,
  getData,
  getScreenRoot,
  getTempo,
  handleTuneRowClick,
  playTunes,
  renderTuneRows,
  setTempo,
  notify,
  showScreen,
  stopPlayback,
} from "../../shared/legacy.js";
import { countSetBars, editSet, listSetScores, shareSet } from "../../shared/legacy-sets.js";
import { getSetCategoryLabel, togglePlayback } from "../../shared/legacy-tune.js";
import { addRepertoire, isKnownRepertoire, listRepertoires } from "../../shared/repertoires.js";
import { openManager } from "./manager.js";
import { NONE, findSets, findTunes } from "./model.js";
import { render } from "./templates.js";

const choice = { repertoire: "", kinds: "both" };

export function showRepertoires() {
  const { content, refs } = render("screen");
  fillCreation(refs);
  fillChoices(refs);
  fillSets(refs);
  fillTunes(refs);
  refs.tempoValue.textContent = getTempo();
  refs.tempo.value = getTempo();
  refs.tempo.addEventListener("input", () => setTempo(refs.tempo.value));
  refs.stop.addEventListener("click", stopPlayback);
  showScreen(content);
  const root = getScreenRoot();
  renderTuneRows(root);
  root.onclick = (event) => handleTuneRowClick(event, showRepertoires);
}

function fillCreation({ newName, create, manage }) {
  const createRepertoire = () => {
    const name = newName.value.trim();
    if (!name) return;
    if (isKnownRepertoire(name)) {
      notify("Ce répertoire existe déjà.");
      return;
    }
    addRepertoire(name);
    choice.repertoire = name;
    showRepertoires();
    notify(`Répertoire « ${name} » créé.`);
  };
  create.addEventListener("click", createRepertoire);
  newName.addEventListener("keydown", ({ key }) => {
    if (key === "Enter") createRepertoire();
  });
  manage.addEventListener("click", openManager);
}

function fillChoices({ repertoire, kinds }) {
  const names = listRepertoires();
  if (choice.repertoire !== NONE && !names.includes(choice.repertoire)) {
    choice.repertoire = names[0] || NONE;
  }
  addOptions(repertoire, [
    ...names.map((name) => ({ value: name, label: `🗂 ${name}` })),
    { value: NONE, label: "Sans répertoire" },
  ]);
  repertoire.value = choice.repertoire;
  repertoire.addEventListener("change", () => {
    choice.repertoire = repertoire.value;
    stopPlayback();
    showRepertoires();
  });
  kinds.value = choice.kinds;
  kinds.addEventListener("change", () => {
    choice.kinds = kinds.value;
    showRepertoires();
  });
}

function fillSets({ sets, setCount, noSet }) {
  if (choice.kinds === "tunes") {
    sets.remove();
    return;
  }
  const found = findSets(choice.repertoire, getData().sets);
  setCount.textContent = `Suites (${found.length})`;
  if (found.length) noSet.replaceWith(...found.map(createSetCard));
}

function createSetCard({ set, index }) {
  const { content, refs } = render("set");
  refs.name.textContent = set.name;
  refs.category.textContent = getSetCategoryLabel(set);
  refs.tuneCount.textContent = `${set.ids.length} morceaux`;
  refs.barCount.textContent = `${countSetBars(set)} mes.`;
  refs.titles.textContent = set.ids.map((id) => findTune(id)?.title || "?").join(" → ");
  refs.play.addEventListener("click", () => {
    const scores = listSetScores(set);
    if (scores.length) togglePlayback(refs.play, "■ Stop", () => playTunes(scores));
  });
  refs.edit.addEventListener("click", () => editSet(index));
  refs.share.addEventListener("click", () => shareSet(index));
  return content;
}

function fillTunes({ tunes, tuneCount, noTune }) {
  if (choice.kinds === "sets" || choice.repertoire === NONE) {
    tunes.remove();
    return;
  }
  const found = findTunes(choice.repertoire, getData().tunes);
  tuneCount.textContent = `Morceaux (${found.length})`;
  if (found.length) noTune.replaceWith(...found.map((tune) => createTuneRow(tune, {})));
}
