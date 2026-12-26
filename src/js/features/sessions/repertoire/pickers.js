/** Fenêtres pour ajouter mes morceaux ou une de mes suites au répertoire d'une session. */
import { openDialog } from "../../../shared/dom.js";
import {
  compareRhythms,
  displayTitle,
  findTune,
  getSets,
  getTunes,
  normalizeTitle,
} from "../../../bridges/common.js";
import { getSetCategory } from "../../../bridges/setlists.js";
import { copyTuneForSharing } from "../../../bridges/sharing.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { createNote, render } from "../templates.js";
import { addTune } from "./contents.js";

const MAX_SHOWN = 300;

/** Change `repertoire`, puis appelle `onAdded`. */
export function pickTunes(repertoire, onAdded) {
  const { dialog, ...refs } = render("tunes-picker").refs;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  const alreadyThere = new Set(repertoire.tunes.map(({ title }) => normalizeTitle(title)));
  const candidates = getTunes()
    .filter(({ learn, title }) => !learn && !alreadyThere.has(normalizeTitle(title)))
    .sort(compareTunes);
  const chosen = new Set();

  const drawButton = () => {
    const plural = chosen.size > 1 ? "x" : "";
    refs.add.textContent = chosen.size ? `Ajouter ${chosen.size} morceau${plural}` : "Ajouter";
    refs.add.disabled = !chosen.size;
  };
  const drawList = () => {
    const query = normalizeTitle(refs.search.value);
    const shown = candidates
      .filter(({ title }) => normalizeTitle(title).includes(query))
      .slice(0, MAX_SHOWN);
    const rows = shown.map((tune) => createTuneRow(tune, chosen, drawButton));
    if (rows.length) refs.list.replaceChildren(...rows);
    else refs.list.replaceChildren(createNote("Aucun morceau à ajouter."));
  };
  refs.search.addEventListener("input", drawList);
  refs.add.addEventListener("click", () => {
    for (const tune of chosen) addTune(repertoire, copyTuneForSharing(tune), normalizeTitle);
    close();
    onAdded();
  });
  drawList();
  drawButton();
}

const compareTunes = (a, b) =>
  compareRhythms(a.rhythm || "?", b.rhythm || "?") ||
  normalizeTitle(a.title).localeCompare(normalizeTitle(b.title));

function createTuneRow(tune, chosen, onChange) {
  const { row, ...refs } = render("picked-tune").refs;
  refs.check.checked = chosen.has(tune);
  refs.check.addEventListener("change", () => {
    if (refs.check.checked) chosen.add(tune);
    else chosen.delete(tune);
    onChange();
  });
  refs.title.textContent = displayTitle(tune.title);
  refs.rhythm.textContent = tune.rhythm || "?";
  refs.tonality.textContent = getKeyLabel(tune);
  return row;
}

/** Ajoute la suite, et ceux de ses morceaux qui manquent. */
export function pickSet(repertoire, onAdded) {
  const { dialog, ...refs } = render("set-picker").refs;
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  const sets = getSets().filter(({ draft }) => !draft);
  if (!sets.length) refs.list.append(createNote("Tu n’as pas encore de suite."));
  for (const set of sets) {
    const { card, name, tunes } = render("picked-set").refs;
    name.textContent = set.name;
    tunes.textContent = set.ids.map((id) => findTune(id)?.title || "?").join(" → ");
    card.addEventListener("click", () => {
      addSet(repertoire, set);
      close();
      onAdded();
    });
    refs.list.append(card);
  }
}

function addSet(repertoire, set) {
  const ids = set.ids
    .map((id) => findTune(id))
    .filter(Boolean)
    .map((tune) => addTune(repertoire, copyTuneForSharing(tune), normalizeTitle));
  repertoire.sets.push({ name: set.name, ids, cat: getSetCategory(set) });
}
