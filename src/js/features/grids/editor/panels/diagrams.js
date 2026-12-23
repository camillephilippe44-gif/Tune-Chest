/** Onglet « Diagrammes » : positions des accords, favoris, création d'un accord. */
import { toast } from "../../../../shared/legacy.js";
import { getOpenStrings, readFrets } from "../../../../shared/legacy-chords.js";
import {
  chooseChordPosition,
  getInstrument,
  openChordEditor,
  setInstrument,
  watchChordPress,
} from "../../../../shared/legacy-diagrams.js";
import {
  attachFavorites,
  createEditorStrip,
  getFavorite,
  isRemovingFavorites,
  playChordPosition,
  playPosition,
  removeFavorite,
  setFavoritesFollowKey,
  toggleFavoriteRemoval,
  toggleFavorites,
  wasDiagramPressed,
} from "../../../../shared/legacy-grids.js";
import { listKeyChords } from "../../../../shared/music/key-chords.js";
import { createRest } from "../../drawing/chord-label.js";
import { render } from "../../templates.js";
import { mountSpecialChords } from "./palette.js";
import { listHabitualChords } from "../../habits.js";

export function createDiagramsPanel(editor) {
  const { tune, grid, showChord } = editor;
  const { content, refs } = render("diagrams-panel");
  refs.rest.replaceWith(createRest());
  mountSpecialChords(refs, editor);
  refs.strip.append(
    createEditorStrip(grid, {
      showChord,
      keyChords: listKeyChords(tune.key).map(showChord),
      usualChords: listHabitualChords(tune.key).map(showChord),
    }),
  );
  refs.strip.addEventListener("click", ({ target }) => useStrip(target, editor));
  refs.strip.addEventListener("change", ({ target }) => {
    if (!target.matches("[data-dgsel]")) return;
    setInstrument(target.value);
    editor.redraw();
  });
  watchChordPress(refs.strip, (chord) => chooseChordPosition(grid, chord, editor.commit));
  return content;
}

/** Les boutons du bandeau sont dessinés par js/features/diagrams/, qui les marque `data-dg…`. */
function useStrip(target, editor) {
  const actions = {
    "[data-dgfo]": toggleFavorites,
    "[data-dgfe]": toggleFavoriteRemoval,
    "[data-dgfk]": (checkbox) => setFavoritesFollowKey(checkbox.checked),
    "[data-dgfa]": attachFavorites,
    "[data-dgf]": (button) => useFavorite(Number(button.dataset.dgf), editor),
    "[data-dgn]": (button) => useDiagram(button, editor),
    "[data-dgnew]": () => createChord(editor),
  };
  for (const [selector, use] of Object.entries(actions)) {
    const element = target.closest(selector);
    if (!element) continue;
    use(element);
    editor.redraw();
    return;
  }
}

/** Garde la position choisie pour cet accord dans cette grille. `chord` : tel qu'on le joue. */
function keepPosition(grid, chord, position) {
  const positions = ((grid.dv ??= {})[getInstrument()] ??= {});
  positions[chord] = position;
}

function useFavorite(index, editor) {
  if (isRemovingFavorites()) {
    removeFavorite(index);
    return;
  }
  const favorite = getFavorite(index);
  if (!favorite || !editor.canAddChord()) return;
  const { chord, position } = favorite;
  keepPosition(editor.grid, chord, position);
  const frets = readFrets(position, getOpenStrings(getInstrument()).length);
  if (frets) playPosition(frets);
  editor.addChord(editor.hearChord(chord));
}

function useDiagram(button, editor) {
  if (wasDiagramPressed(button) || !editor.canAddChord()) return;
  const chord = button.dataset.dgn;
  playChordPosition(editor.grid, chord);
  editor.addChord(editor.hearChord(chord));
}

function createChord(editor) {
  openChordEditor({
    onFavoriteChange: editor.redraw,
    onConfirm(chord, position) {
      if (!editor.canAddChord()) return;
      keepPosition(editor.grid, chord, position);
      toast("▦ Accord ajouté", `${chord} · mesure ${editor.selection.current + 1}`);
      editor.addChord(editor.hearChord(chord));
    },
  });
}
