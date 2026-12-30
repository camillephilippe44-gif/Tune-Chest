/** Paroles, grille et boutons d'une chanson, chacun à part, pour « Réviser » (features/practice/). */
import { getCapo } from "./capo-use.js";
import { createChordControls } from "./chord-controls.js";
import { fitLines, listFittedLines } from "./fit-lines.js";
import { createLyrics } from "./lyrics-view.js";
import { createSongGrid, getShownSheet } from "./song-grid.js";
import { getShift } from "./transposition.js";
import { areChordsHidden, areVerseStartsLarge } from "./view-settings.js";
import { setCssVariables } from "../../shared/dom.js";

const SMALLEST_LYRICS = 11;

export const songParts = {
  createControls: createChordControls,
  createGrid: createSongGrid,
  /** Grille libre que je vois, ou `null`. */
  getSheet: getShownSheet,
  getCapo,
  /** Accords masqués : la grille l'est aussi, tant que rien n'est précisé pour le Live. */
  areChordsHidden,
  createLyrics: (song) =>
    createLyrics(song, {
      shift: getShift(song),
      areChordsHidden: areChordsHidden(song),
      hasLargeStarts: areVerseStartsLarge(),
    }),
  /** Aucune ligne coupée : `size`, ou plus petit si une ligne ne tient pas. */
  fitLyrics(holder, size) {
    fitLines(holder, listFittedLines(holder), {
      smallest: Math.min(SMALLEST_LYRICS, size),
      largest: size,
      setSize: (fitted) => setCssVariables(holder, { "--lyrics-size": `${fitted}px` }),
    });
  },
};
