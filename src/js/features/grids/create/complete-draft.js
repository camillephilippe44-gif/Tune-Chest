/** Suite d'une « grille seule » : écrire sa partition, ou la donner au morceau qui a la sienne. */
import { openDialog } from "../../../shared/dom.js";
import {
  displayTitle,
  findTune,
  getData,
  getSets,
  getTunes,
  normalizeTitle,
  notify,
  redrawTuneList,
  saveData,
  toast,
} from "../../../bridges/common.js";
import { countScore, editScoreText, revealTune } from "../../../bridges/grids.js";
import { parseTune } from "../../../bridges/tune.js";
import { copyData } from "../../../shared/lists.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { listSetsToLearn } from "../../../shared/sets-to-learn.js";
import { hasGrid, listFilledGrids, listGrids, setGrids } from "../model/tune-grids.js";
import { render } from "../templates.js";
import { writeChordsInScore } from "../score/write-chords.js";

const MAX_RESULTS = 60;

export function writeScoreOnGrid(id) {
  const tune = findTune(id);
  if (!tune) return;
  const [grid] = listGrids(tune);
  editScoreText({
    title: tune.title,
    abc: (grid && writeChordsInScore(tune.abc, grid)) || tune.abc,
    draftKey: "gw",
    onSave: (abc) => saveScore(tune, abc),
  });
}

function saveScore(tune, abc) {
  if (!parseTune(abc)) {
    notify("Partition invalide.");
    return;
  }
  tune.abc = removeWrittenChords(abc);
  Object.assign(tune, countScore(tune.abc));
  delete tune.gfirst;
  saveData();
  redrawTuneList();
  toast(
    "🎼 Partition enregistrée",
    `${tune.title} · toujours en brouillon : valide-le quand tout est prêt`,
  );
}

export function linkGridToTune(id) {
  const draft = findTune(id);
  if (!draft) return;
  const { dialog, ...refs } = render("link-grid").refs;
  refs.heading.textContent = `🔗 Associer la grille de « ${draft.title} »`;
  refs.search.value = draft.title;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  const showResults = () => {
    const tunes = findCandidates(draft, refs.search.value);
    refs.results.replaceChildren(
      ...tunes.map((tune) =>
        createResult(tune, () => {
          if (moveGrids(draft, tune)) close();
        }),
      ),
      ...(tunes.length ? [] : [render("no-link-result").content]),
    );
  };
  refs.search.addEventListener("input", showResults);
  showResults();
}

/** Morceaux avec une partition ; ceux qui ont le plus de mots cherchés en premier. */
function findCandidates(draft, text) {
  const words = normalizeTitle(text).split(/\s+/).filter(Boolean);
  return getTunes()
    .filter(({ id, abc, gfirst }) => id !== draft.id && abc && !gfirst)
    .map((tune) => {
      const title = normalizeTitle(tune.title);
      return { tune, score: words.filter((word) => title.includes(word)).length };
    })
    .filter(({ score }) => !words.length || score > 0)
    .sort((a, b) => b.score - a.score || a.tune.title.localeCompare(b.tune.title))
    .slice(0, MAX_RESULTS)
    .map(({ tune }) => tune);
}

function createResult(tune, onChoose) {
  const { button, title, details } = render("link-result").refs;
  title.textContent = displayTitle(tune.title);
  const notes = [
    tune.rhythm || "",
    tune.key || "",
    ...(tune.draft ? ["brouillon"] : []),
    ...(hasGrid(tune) ? ["a déjà une grille"] : []),
  ];
  details.textContent = notes.join(" · ");
  button.addEventListener("click", onChoose);
  return button;
}

/** Donne les grilles du brouillon au morceau, puis retire le brouillon. Rend `false` si elle est vide. */
function moveGrids(draft, tune) {
  const moved = listFilledGrids(draft).map(copyData);
  if (!moved.length) {
    notify("Cette grille est encore vide.");
    return false;
  }
  const own = listFilledGrids(tune);
  const grids = [...own, ...moved];
  setGrids(tune, grids);
  getData().tunes = getTunes().filter(({ id }) => String(id) !== String(draft.id));
  for (const set of [...getSets(), ...listSetsToLearn()]) {
    set.ids = set.ids.filter((id) => String(id) !== String(draft.id));
  }
  saveData();
  revealTune(tune);
  const detail = own.length ? ` · ajoutée comme grille n° ${grids.length}` : "";
  toast("🔗 Grille associée", displayTitle(tune.title) + detail);
  return true;
}
