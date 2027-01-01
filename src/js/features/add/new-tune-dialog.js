/** Fenêtre « Nouveau morceau » : titre, rythme et tonalité d'une partition vierge. */
import { createBarCount } from "../../shared/bar-count/bar-count.js";
import { addOptions, openDialog } from "../../shared/dom.js";
import { createBlankBars } from "../../shared/music/blank-bars.js";
import { findMeter } from "../../shared/music/rhythms.js";
import {
  confirmAction,
  displayTitle,
  getTunes,
  notify,
  refreshNavigation,
  saveData,
  toast,
} from "../../bridges/common.js";
import {
  createBlankAbc,
  listBlankRhythms,
  openNewScoreEditor,
  parseAbc,
} from "../../bridges/search.js";
import { render } from "./templates.js";

const KEYS = [
  ...["D maj", "G maj", "A maj", "C maj", "F maj", "Bb maj", "E maj"],
  ...["E min", "A min", "B min", "D min", "G min"],
  ...["E dor", "A dor", "D dor", "G dor"],
  ...["A mix", "D mix", "G mix"],
];

export function openNewTuneDialog(suggestedTitle) {
  const { refs } = render("new-tune");
  const close = openDialog(refs.dialog);
  const toOption = (value) => ({ value, label: value });
  addOptions(refs.rhythm, listBlankRhythms().map(toOption));
  addOptions(refs.key, KEYS.map(toOption));
  const barCount = createBarCount();
  refs.choices.after(barCount.element);
  refs.title.value = suggestedTitle;
  refs.close.addEventListener("click", close);
  refs.open.addEventListener("click", () => {
    const title = refs.title.value.trim();
    if (!title) {
      notify("Donne un titre au morceau.");
      return;
    }
    close();
    openNewScoreEditor({
      title,
      abc:
        createBlankAbc(title, refs.rhythm.value, refs.key.value) +
        createBlankBars(findMeter(refs.rhythm.value), barCount.read()),
      onSave: (abc) => saveDraft(title, abc),
    });
  });
}

async function saveDraft(title, abc) {
  if (!hasNotes(abc)) {
    const question = "La partition ne contient encore aucune note. Créer le morceau quand même ?";
    if (!(await confirmAction(question))) return;
  }
  const [tune] = parseAbc(abc);
  if (!tune) {
    notify("Partition invalide.");
    return;
  }
  Object.assign(tune, { title: displayTitle(title), added: Date.now(), draft: 1 });
  getTunes().push(tune);
  saveData();
  refreshNavigation();
  notify(`📝 « ${tune.title} » est enregistré en brouillon.`);
  toast("📝 Brouillon enregistré", `${tune.title} · Mes morceaux → Brouillons`);
}

function hasNotes(abc) {
  const lines = abc.split("\n").filter((line) => !/^[A-Za-z]:/.test(line));
  return /[A-Ga-g]/.test(lines.join(""));
}
