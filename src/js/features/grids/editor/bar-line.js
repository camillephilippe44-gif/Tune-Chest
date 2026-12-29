/** Ligne du bas : annuler, mesure choisie, champ où taper ses accords, mesure suivante. */
import { readSymbols } from "../../../shared/music/chord-names.js";
import { formatBar, readBar } from "../model/bar-text.js";
import { selectBar } from "../model/selection.js";
import { drawChordDetails } from "./chord-details.js";
import { preferences, setPanelReduced } from "./preferences.js";

/** `onType` redessine la grille seule. Rend `{ draw, show }` ; `show` : seulement la mesure choisie. */
export function mountBarLine(refs, editor, { onType }) {
  const { grid, selection, history } = editor;
  refs.undo.addEventListener("click", () => editor.move(-1));
  refs.redo.addEventListener("click", () => editor.move(1));
  refs.chords.addEventListener("input", () => {
    const chords = readBar(refs.chords.value, readSymbols);
    grid.m[selection.current] = chords.map(editor.hearChord);
    editor.record({ isTyping: true });
    showHistory();
    drawChordDetails(refs.chordDetails, editor);
    onType();
  });
  refs.chords.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    refs.next.click();
    editor.scrollToSelection();
    refs.chords.select();
  });
  refs.barNumber.addEventListener("click", () => {
    preferences.areBarToolsOpen = !preferences.areBarToolsOpen;
    if (!preferences.areBarToolsOpen) selectBar(selection, selection.current);
    editor.redraw();
  });
  refs.details.addEventListener("click", () => {
    preferences.areDetailsOpen = !preferences.areDetailsOpen;
    editor.redraw();
  });
  refs.next.addEventListener("click", () => {
    const isLast = selection.current >= grid.m.length - 1;
    if (isLast) {
      grid.m.push([]);
      editor.record();
    }
    editor.goToBar(1);
  });
  refs.reduce.addEventListener("click", () => {
    setPanelReduced(!preferences.isPanelReduced);
    editor.redraw();
  });
  return { draw, show };

  function draw() {
    refs.panel.classList.toggle("is-reduced", preferences.isPanelReduced);
    refs.reduce.textContent = preferences.isPanelReduced ? "▴" : "▾";
    refs.barNumber.classList.toggle("p", preferences.areBarToolsOpen);
    refs.details.classList.toggle("p", preferences.areDetailsOpen);
    showHistory();
    show();
    drawChordDetails(refs.chordDetails, editor);
  }

  function show() {
    refs.barNumber.textContent = `Mes. ${selection.current + 1}`;
    refs.chords.value = formatBar(editor.getBar().map(editor.showChord));
  }

  function showHistory() {
    refs.undo.disabled = !history.canUndo();
    refs.redo.disabled = !history.canRedo();
  }
}
