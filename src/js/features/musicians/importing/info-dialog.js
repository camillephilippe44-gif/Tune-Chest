/** Fenêtre « ℹ️ Importer ses infos » : choisir ce qu'on reprend. */
import { openDialog } from "../../../shared/dom.js";
import { displayTitle, saveData, toast } from "../../../shared/legacy.js";
import { getDifficultyName, getPopularityName } from "../../../shared/legacy-musicians.js";
import { render } from "../templates.js";
import { applyInfoChanges, listInfoChanges } from "./info-changes.js";

const NAMES = { popularity: getPopularityName, difficulty: getDifficultyName };

export function openInfoDialog({ tune, ownTune, owner, onDone }) {
  const { dialog, ...refs } = render("info-dialog").refs;
  refs.title.textContent = `ℹ️ Infos de ${owner} · ${displayTitle(tune.title)}`;
  const choices = listInfoChanges(tune, ownTune, NAMES).map(createChoice);
  refs.choices.replaceWith(...choices.map(({ element }) => element));
  const close = openDialog(dialog);
  refs.close.addEventListener("click", close);
  refs.apply.addEventListener("click", () => {
    const ids = choices.filter(({ box }) => box.checked).map(({ id }) => id);
    applyInfoChanges(tune, ownTune, ids, owner);
    saveData();
    close();
    toast("ℹ️ Infos mises à jour", ownTune.title);
    onDone();
  });
}

function createChoice({ id, name, value, current }) {
  const { choice, box, ...refs } = render("info-choice").refs;
  refs.name.textContent = name;
  refs.value.textContent = value;
  refs.current.textContent = `Chez toi : ${current}`;
  return { id, element: choice, box };
}
