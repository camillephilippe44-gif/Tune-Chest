/** Grilles d'un set : celle du set entier et celle de chaque morceau, une par musicien. */
import {
  createSheetChoice,
  createSetSheet,
  findShownSheet,
  openFreeSheet,
} from "../../../bridges/band.js";
import { describeSetItems, hasSheet, listSetParts } from "../repertoire/sets.js";
import { render } from "../templates.js";

export function mountSheets(refs, page) {
  const { band, set } = page;
  const entries = describeSetItems(band, set);
  const open = (id, options) => openFreeSheet(id, { ...options, onClose: page.redraw });
  /** Une autre grille s'affiche ici ; la mienne, à écrire, s'ouvre en grand. */
  const showChosen = (options) => (options.isEditing ? open(set.id, options) : page.redraw());
  mountSetSheet();
  if (entries.length < 2) refs.tuneSheets.remove();
  else refs.tuneSheets.append(...entries.map(createTuneButton));

  function mountSetSheet() {
    const shown = findShownSheet(set.id);
    const unused = shown ? [refs.writeSheet] : [refs.editSheet, refs.sheet];
    for (const part of unused) part.remove();
    refs.writeSheet.addEventListener("click", () => open(set.id, { isEditing: true }));
    refs.sheetChoice.replaceWith(createSheetChoice(set.id, showChosen) || "");
    if (!shown) return;
    if (!shown.canWrite) refs.editSheet.remove();
    refs.editSheet.addEventListener("click", () => open(set.id, { isEditing: true }));
    refs.sheet.append(createSetSheet(shown.sheet, listSetParts(band, set)));
    refs.sheet.addEventListener("click", () => open(set.id));
    refs.sheet.addEventListener("keydown", (event) => {
      if (event.key === "Enter") open(set.id);
    });
  }

  function createTuneButton({ item, title }) {
    const { button, title: name } = render("tune-sheet").refs;
    name.textContent = title;
    button.classList.toggle("sgok", hasSheet(item));
    button.addEventListener("click", () => open(`${set.id}/${item.id}`));
    return button;
  }
}
