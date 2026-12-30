/** Grille d'un titre : celle du set entier, sinon celle de chaque morceau ; ou celle de la chanson. */
import { displayTitle } from "../../bridges/common.js";
import {
  createCellGrid,
  createSetSheet,
  createSheetChoice,
  createSheetPreview,
  getSetCapoShift,
  getSongParts,
} from "../../bridges/practice.js";
import { hasTuneGrid } from "./material.js";
import { getTextSize } from "./settings.js";
import { render } from "./templates.js";

const NO_SHIFT = { semitones: 0, spelling: null };

/** `openSheet(id)` ouvre la grille libre en grand, pour l'écrire ; `redraw` redessine la page. */
export function createGrids({ set, setId, song, tunes }, { openSheet, redraw }) {
  const choose = (id) =>
    createSheetChoice(id, (options) => (options.isEditing ? openSheet(id, options) : redraw()));
  if (song) {
    return [createBlock("", getSongParts().createGrid(song, getTextSize()), choose(song.id))];
  }
  if (set?.sheet) return [createBlock("", createSetSheet(set.sheet, set.parts), choose(setId))];
  return tunes.map((tune, index) => {
    if (!hasTuneGrid(tune)) return "";
    const choice = set && tune.sheet && choose(`${setId}/${set?.parts[index].id}`);
    return createBlock(displayTitle(tune.title), createTuneGrid(tune), choice);
  });
}

function createBlock(title, grid, choice) {
  const { content, refs } = render("practice-grid");
  if (title) refs.title.textContent = title;
  else refs.title.remove();
  refs.choice.replaceWith(choice || "");
  refs.grid.append(grid);
  return content;
}

function createTuneGrid({ sheet, grid, capo, key }) {
  const shift = capo ? getSetCapoShift(capo, key) : NO_SHIFT;
  return sheet ? createSheetPreview(sheet, shift) : createCellGrid(grid, getTextSize(), shift);
}
