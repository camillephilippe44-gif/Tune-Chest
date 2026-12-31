/** Écrire les accords au stylet dans les mesures (shared/ink/chord-pen.js). */
import { readChords } from "../../../shared/ink/chord-reader/read-chords.js";
import { watchChordPen } from "../../../shared/ink/chord-pen.js";
import { CONTINUES, listParts } from "../../../shared/music/bar-places.js";
import { listKeyChords } from "../../../shared/music/key-chords.js";
import { writeIntoBar } from "../../../shared/music/handwritten-bar.js";
import { findTouchedPlace } from "../drawing/chosen-place.js";
import { describeBarCut } from "./bar-cut.js";
import { preferences } from "./preferences.js";

/** `drawBars` redessine les mesures seules, sans toucher au reste de la fenêtre. */
export function watchHandwriting(dialog, editor, { drawBars }) {
  watchChordPen(dialog, {
    isActive: () => preferences.isHandwriting && !preferences.writing.isCutting,
    findPlace(cell, point) {
      const index = Number(cell.dataset.bar);
      const bar = editor.getBarAt(index);
      const isSplit = listParts(bar).length > 1;
      const part = isSplit ? findTouchedPlace(bar, cell, point, editor.grid.ts) : 0;
      const cut = describeBarCut(editor, index);
      return { key: `${index}/${part}`, index, part, bar, isSingle: isSplit, cut };
    },
    read(strokes, { isSingle }) {
      const usualChords = listKeyChords(editor.tune.key).map(editor.showChord);
      return readChords(strokes, { usualChords, isSingle });
    },
    onWrite({ index, part, bar }, chords) {
      const heard = chords.map((chord) => (chord === CONTINUES ? chord : editor.hearChord(chord)));
      change(index, writeIntoBar(bar, part, heard));
    },
    onClear: (cells) => editor.clearBars(cells.map((cell) => Number(cell.dataset.bar))),
    onCut: ({ index }, bar) => change(index, bar),
  });

  function change(index, bar) {
    editor.isFollowing = false;
    editor.writeBar(index, bar);
    drawBars();
    editor.showCurrentBar();
  }
}
