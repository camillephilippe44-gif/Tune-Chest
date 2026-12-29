/** Grilles d'un set, une par musicien : celle du set entier, et celle de chaque morceau sur sa carte. */
import {
  createSheetChoice,
  createSetSheet,
  findShownSheet,
  openFreeSheet,
} from "../../../bridges/band.js";
import { listSetParts } from "../repertoire/sets.js";

export function mountSheets(refs, page) {
  const { band, set } = page;
  const open = (id, options) => openFreeSheet(id, { ...options, onClose: page.redraw });
  /** Une autre grille s'affiche ici ; la mienne, à écrire, s'ouvre en grand. */
  const showChosen = (options) => (options.isEditing ? open(set.id, options) : page.redraw());
  mountSetSheet();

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
}

/** Grille d'un morceau, sur sa carte : un bouton pour l'écrire, puis la grille à toucher. */
export function mountTuneSheet({ writeTuneSheet, tuneSheet }, { band, set, redraw }, { item }) {
  // Un seul morceau : sa grille est celle du set, déjà montrée plus bas.
  const isAlone = set.it.length < 2;
  const id = isAlone ? set.id : `${set.id}/${item.id}`;
  const shown = findShownSheet(id);
  const open = () => openFreeSheet(id, { isEditing: !shown, onClose: redraw });
  const label = shown ? "Voir la grille de ce morceau" : "Écrire la grille de ce morceau";
  Object.assign(writeTuneSheet, { ariaLabel: label, title: label });
  writeTuneSheet.classList.toggle("sgok", Boolean(shown));
  writeTuneSheet.addEventListener("click", open);
  if (!shown || isAlone) {
    tuneSheet.remove();
    return;
  }
  const parts = listSetParts(band, { ...set, it: [item] });
  tuneSheet.append(createSetSheet(shown.sheet, parts));
  tuneSheet.addEventListener("click", open);
  tuneSheet.addEventListener("keydown", (event) => {
    if (event.key === "Enter") open();
  });
}
