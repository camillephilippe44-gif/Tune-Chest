/**
 * Version de grille en cours d'écriture : ce qui est choisi, les changements et leur enregistrement.
 * Les parties de la fenêtre lisent l'éditeur et l'appellent ; `redraw` les redessine toutes.
 */
import { notify, saveData, toast } from "../../../bridges/common.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { MAX_CHORDS } from "../model/bar-text.js";
import { createSelection, keepInside, listSelected, selectBar } from "../model/selection.js";
import { createHistory } from "./history.js";
import { listHabitualChords } from "../habits.js";

/** `onRecord` est appelée après chaque changement ; `onAdvance` quand on passe à la mesure suivante. */
export function createEditor({ tune, grid, index }, { onRedraw, onRecord, onAdvance }) {
  const history = createHistory(grid);
  const selection = createSelection();

  const editor = {
    tune,
    grid,
    index,
    history,
    selection,
    /** La sélection suit la lecture, tant que la personne ne choisit pas elle-même une mesure. */
    isFollowing: true,
    /** Formulaire ouvert dans un onglet : `automatic`, `regenerate`, `score`, `partNames`, ou rien. */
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
    canAddChord,
    addChord,
    goToBar,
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

  /** Rend `false`, et le dit, si la mesure est pleine. */
  function canAddChord() {
    if (editor.getBar().length < MAX_CHORDS) return true;
    notify("Cette mesure a déjà 4 accords.");
    return false;
  }

  /** Ajoute un accord entendu à la fin de la mesure ; pleine, on passe à la suivante. */
  function addChord(chord) {
    if (!canAddChord()) return;
    const bar = editor.getBar();
    grid.m[selection.current] = [...bar, chord];
    const isFull = bar.length + 1 === MAX_CHORDS;
    if (isFull && selection.current < grid.m.length - 1) {
      selectBar(selection, selection.current + 1);
      onAdvance();
    }
    editor.commit();
  }

  function goToBar(step) {
    const target = selection.current + step;
    editor.isFollowing = false;
    selectBar(selection, Math.max(0, Math.min(grid.m.length - 1, target)));
    onRedraw();
  }

  function move(step) {
    if (!history.move(step)) return;
    keepInside(selection, grid.m.length);
    saveData();
    onRecord();
    onRedraw();
    toast(step < 0 ? "↶ Annulé" : "↷ Rétabli", "");
  }
}
