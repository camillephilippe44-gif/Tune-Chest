/** Paroles, grille et boutons d'une chanson, chacun à part, pour « Réviser » (features/practice/). */
import { getCapo } from "./capo-use.js";
import { createChordControls } from "./chord-controls.js";
import { fitLines, listFittedLines } from "./fit-lines.js";
import { createLyrics } from "./lyrics-view.js";
import { createSongGrid } from "./song-grid.js";
import { getShift } from "./transposition.js";
import { areChordsHidden } from "./view-settings.js";
import { setCssVariables } from "../../shared/dom.js";

const SMALLEST_LYRICS = 11;

export const songParts = {
  createControls: createChordControls,
  createGrid: createSongGrid,
  getCapo,
  createLyrics: (song) =>
    createLyrics(song, { shift: getShift(song), areChordsHidden: areChordsHidden(song) }),
  /** Aucune ligne coupée : `size`, ou plus petit si une ligne ne tient pas. */
  fitLyrics(holder, size) {
    fitLines(holder, listFittedLines(holder), {
      smallest: Math.min(SMALLEST_LYRICS, size),
      largest: size,
      setSize: (fitted) => setCssVariables(holder, { "--lyrics-size": `${fitted}px` }),
    });
  },
};
