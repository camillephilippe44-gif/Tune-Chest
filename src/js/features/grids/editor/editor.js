/**
 * Version de grille en cours d'écriture : ce qui est choisi, les changements et leur enregistrement.
 * Les parties de la fenêtre lisent l'éditeur et l'appellent ; `redraw` les redessine toutes.
 */
import { saveData, toast } from "../../../bridges/common.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { cutBarAt } from "../../../shared/ink/cut-line.js";
import { isCounterclockwise } from "../drawing/diagonal-bar.js";
import { countBeats } from "../model/diagonals.js";
import { settings } from "../settings.js";
import { createBarWriting } from "../model/bar-writing.js";
import { createSelection, keepInside, listSelected, selectBar } from "../model/selection.js";
import { createHistory } from "./history.js";
import { listHabitualChords } from "../habits.js";

/** `onRecord` est appelée après chaque changement ; `onAdvance` quand on passe à la mesure suivante. */
export function createEditor({ tune, grid, index }, { onRedraw, onRecord, onAdvance }) {
  const history = createHistory(grid);
  const selection = createSelection();
  const writing = createBarWriting({ grid, selection });

  const editor = {
    tune,
    grid,
    index,
    history,
    selection,
    /** La sélection suit la lecture, tant que la personne ne choisit pas elle-même une mesure. */
    isFollowing: true,
    /** Formulaire ouvert dans un onglet : `score`, `partNames`, ou rien. */
    form: null,
    redraw: onRedraw,
    /** Relevés à l'ouverture : les boutons ne changent pas de place pendant le travail. */
    usualChords: listHabitualChords(tune.key),

    // Accords : enregistrés tels qu'on les entend, montrés dans la position du capo.
    showChord: (chord) => transposeChord(chord, -(grid.capo || 0)),
    hearChord: (chord) => transposeChord(chord, grid.capo || 0),

    getBar: () => grid.m[selection.current] || [],
    /** Change la mesure choisie et redessine. */
    setBar(chords) {
      grid.m[selection.current] = chords;
      editor.commit();
    },
    addChord,
    goToBar,

    // Places d'une mesure découpée (model/bar-writing.js)
    getPlaces: writing.getPlaces,
    getBarAt: writing.getBarAt,
    forgetPlaces: writing.reset,
    choosePart: writing.choosePart,
    chooseSplit(beats) {
      editor.isFollowing = false;
      writing.chooseSplit(beats);
      editor.commit();
    },
    drawBar(index, bar) {
      editor.isFollowing = false;
      writing.drawBar(index, bar);
      editor.commit();
    },
    /** `place` : de 0 à 1 dans la mesure. */
    cutBar(index, place) {
      const options = {
        isTriple: countBeats(grid.ts) === 3,
        isCounterclockwise: isCounterclockwise(),
        isSlanted: settings.isDiagonal,
      };
      editor.drawBar(index, cutBarAt(editor.getBarAt(index), place, options));
    },
    /** Rend l'accord changé, ou `null` s'il n'y en a pas. */
    changeLastChord(change) {
      const changed = writing.changeLast(change);
      if (changed) editor.commit();
      return changed;
    },
    getLastChord: writing.getLastChord,
    eraseLastChord() {
      writing.erase();
      editor.commit();
    },
    listSelected: () => listSelected(selection),

    /** Enregistre sans redessiner. */
    record(options) {
      saveData();
      history.record(options);
      onRecord();
    },
    /** Enregistre et redessine. */
    commit() {
      keepInside(selection, grid.m.length);
      editor.record();
      onRedraw();
    },
    move,
  };
  return editor;

  /** Écrit un accord entendu dans la place choisie ; mesure remplie, on passe à la suivante. */
  function addChord(chord) {
    editor.isFollowing = false;
    if (writing.write(chord)) onAdvance();
    editor.commit();
  }

  function goToBar(step) {
    const target = selection.current + step;
    editor.isFollowing = false;
    writing.reset();
    selectBar(selection, Math.max(0, Math.min(grid.m.length - 1, target)));
    onRedraw();
  }

  function move(step) {
    if (!history.move(step)) return;
    keepInside(selection, grid.m.length);
    saveData();
    onRecord();
    onRedraw();
    toast(step < 0 ? "Annulé" : "Rétabli", "");
  }
}
