/** « Nouvelle grille, sans partition » : un brouillon, dont la partition viendra plus tard. */
import { addOptions, openDialog } from "../../../shared/dom.js";
import { displayTitle, getTunes, notify, saveData, toast } from "../../../bridges/common.js";
import { setOpenTuneId } from "../../../bridges/catalog.js";
import {
  createBlankScore,
  getMeter,
  listScoreRhythms,
  openFreeSheet,
  redrawCurrentScreen,
} from "../../../bridges/grids.js";
import { parseTune } from "../../../bridges/tune.js";
import { openGridEditor } from "../editor/window.js";
import { render } from "../templates.js";
import { createGridOfParts, writeBlankScore } from "./blank-score.js";

const KEYS = [
  ...["D maj", "G maj", "A maj", "C maj", "F maj", "Bb maj", "E maj"],
  ...["E min", "A min", "B min", "D min", "G min"],
  ...["E dor", "A dor", "D dor", "G dor", "A mix", "D mix", "G mix"],
];
const PART_COUNTS = [1, 2, 3, 4, 5, 6];
const USUAL_PART_COUNT = 2;
const SINGLE_REEL = "single reel";
const IN_BARS_HELP = "Tu connais la longueur : parties de 8 mesures.";
const FREE_HELP =
  "Pour noter vite une suite d’accords, une partie ou un plan : des blocs libres, sans nombre de mesures.";

const toOption = (value) => ({ value, label: value });

export function openNewGrid(title = "") {
  const { dialog, ...refs } = render("new-grid").refs;
  let isFree = false;
  const chooseKind = (free) => {
    isFree = free;
    refs.free.classList.toggle("on", free);
    refs.inBars.classList.toggle("on", !free);
    refs.parts.hidden = free;
    refs.help.textContent = free ? FREE_HELP : IN_BARS_HELP;
  };
  chooseKind(false);
  refs.free.addEventListener("click", () => chooseKind(true));
  refs.inBars.addEventListener("click", () => chooseKind(false));

  refs.title.value = title;
  addOptions(refs.rhythm, listScoreRhythms().map(toOption));
  addOptions(refs.key, KEYS.map(toOption));
  addOptions(refs.partCount, PART_COUNTS.map(toOption));
  refs.partCount.value = USUAL_PART_COUNT;
  // Un single reel a deux parties de 8 mesures ; les autres airs, deux parties de 8 jouées deux fois.
  refs.rhythm.addEventListener("change", () => {
    refs.isRepeated.checked = refs.rhythm.value !== SINGLE_REEL;
  });

  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  refs.create.addEventListener("click", () => {
    const wanted = {
      title: refs.title.value.trim(),
      rhythm: refs.rhythm.value,
      key: refs.key.value,
      partCount: Number(refs.partCount.value),
      isRepeated: refs.isRepeated.checked,
    };
    if (!wanted.title) {
      notify("Donne un nom (même provisoire) au morceau.");
      return;
    }
    const tune = isFree ? createFreeTune(wanted) : createTuneInBars(wanted);
    if (!tune) {
      notify("Création impossible.");
      return;
    }
    close();
    openCreated(tune, isFree);
  });
}

function createFreeTune({ title, rhythm, key }) {
  return addDraft(createBlankScore(title, rhythm, key), title, { zg: { e: [], key } });
}

function createTuneInBars({ title, rhythm, key, partCount, isRepeated }) {
  const [count, unit] = getMeter(rhythm);
  const grid = createGridOfParts(partCount, isRepeated, `${count}/${unit}`);
  const eighths = Math.round((count * 8) / unit);
  const abc = writeBlankScore(createBlankScore(title, rhythm, key), grid, eighths);
  return addDraft(abc, title, { grid });
}

function addDraft(abc, title, content) {
  const tune = parseTune(abc);
  if (!tune) return null;
  Object.assign(
    tune,
    { title: displayTitle(title), added: Date.now(), draft: 1, gfirst: 1 },
    content,
  );
  getTunes().push(tune);
  saveData();
  setOpenTuneId(String(tune.id));
  return tune;
}

function openCreated(tune, isFree) {
  const detail = `${tune.title} · en brouillon`;
  if (isFree) {
    openFreeSheet(tune.id, { isEditing: true, onClose: redrawCurrentScreen });
    toast("✏️ Grille libre créée", detail);
    return;
  }
  openGridEditor(tune.id);
  toast("🎸 Grille créée", detail);
}
