/** Liste des sets du groupe. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { saveData, scrollToTop } from "../../../shared/legacy.js";
import { openFreeSheet } from "../../../shared/legacy-band.js";
import { categoryLabel, rhythmColor } from "../../../shared/legacy-setlists.js";
import { moveToBin, SET } from "../bin.js";
import { updateView } from "../store.js";
import { createMessage, render } from "../templates.js";
import { formatDuration } from "./keys.js";
import { openPicker, SETS } from "./picker.js";
import {
  addSet,
  describeSetKeys,
  getSetName,
  getSetRhythm,
  hasSheet,
  listSetTitles,
  UNKNOWN,
} from "./sets.js";

const NO_SET =
  "Aucun set. Donne-lui un nom, ajoute les morceaux, la durée, une note, " +
  "et écris sa grille comme sur une feuille.";

export function createSetList(band, refresh) {
  const { content, refs } = render("set-list");
  refs.create.addEventListener("click", () => {
    openSet(addSet(band).id);
    saveData();
    document.querySelector(".band-set-name")?.focus();
  });
  refs.fromSet.addEventListener("click", () => openPicker(band, { kind: SETS, onClose: refresh }));

  const total = band.zs.reduce((sum, { du: seconds }) => sum + (seconds || 0), 0);
  if (total) refs.duration.textContent = formatDuration(total);
  else refs.total.remove();
  const sets = [...band.zs].sort((a, b) => getSetName(band, a).localeCompare(getSetName(band, b)));
  refs.sets.replaceWith(...(sets.length ? sets.map(createCard) : [createMessage(NO_SET)]));
  return content;

  function openSet(id) {
    updateView({ s: id });
    refresh();
    scrollToTop();
  }

  function createCard(set) {
    const { content: card, refs: parts } = render("band-set");
    const rhythm = getSetRhythm(band, set);
    const titles = listSetTitles(band, set);
    setCssVariables(parts.card, { "--rc": rhythmColor(rhythm) });
    parts.name.textContent = getSetName(band, set);
    setTextOrRemove(parts.titles, set.name && titles !== set.name && titles);
    setTextOrRemove(parts.rhythm, rhythm !== UNKNOWN && categoryLabel(rhythm));
    parts.details.append(
      [describeSetKeys(band, set), formatDuration(set.du), set.ins].filter(Boolean).join(" · "),
    );
    parts.card.addEventListener("click", ({ target }) => {
      if (!target.closest("button")) openSet(set.id);
    });
    parts.sheet.classList.toggle("sgok", hasSheet(set));
    parts.sheet.addEventListener("click", () => openFreeSheet(set.id));
    parts.remove.addEventListener("click", () => {
      moveToBin(band, SET, set);
      refresh();
    });
    return card;
  }
}
