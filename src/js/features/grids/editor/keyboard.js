/** Raccourcis du clavier de l'éditeur de grille. */
import { hasCommand, isPressingButton, isTyping } from "../../../shared/keyboard.js";
import { showKeyboardHelp } from "../../../bridges/grids.js";
import { getBarsPerLine } from "../model/blocks.js";
import { extendSelection } from "../model/selection.js";
import { DIAGRAMS, openTab } from "./preferences.js";

/** Fenêtres posées sur l'éditeur : elles ont leurs propres raccourcis. */
const WINDOWS_ABOVE = "#svmod, #cmmod, .chord-editor, .action-sheet-backdrop, .leave-dialog";
const UNDO_FIELDS = 'textarea, input:not([type="range"])';

/** Avec ⌘ ou Ctrl : outils des mesures choisies (bar-tools.js). */
const BAR_TOOLS = { c: "copy", v: "paste", a: "all" };

/**
 * `signal` arrête l'écoute quand la fenêtre se ferme ; `useBarTool(nom)` utilise un outil des mesures.
 */
export function watchKeyboard({ chords, fullScreen }, editor, tools) {
  const { signal, player, useBarTool, save } = tools;
  document.addEventListener("keydown", readKey, { signal });

  function readKey(event) {
    if (event.defaultPrevented || isPressingButton(event)) return;
    if (document.querySelector(WINDOWS_ABOVE)) return;
    const action = findAction(event);
    if (!action) return;
    event.preventDefault();
    action();
  }

  function findAction(event) {
    const { key, target } = event;
    if (hasCommand(event)) {
      if (key.toLowerCase() === "s") return save;
      return target.matches?.(UNDO_FIELDS) ? null : findCommand(key.toLowerCase(), event.shiftKey);
    }
    if (event.altKey || isTyping(event)) return null;
    if (/^[A-G]$/.test(key)) return () => typeChord(key);
    const move = event.shiftKey ? extend : goToBar;
    const lineLength = getBarsPerLine(editor.grid);
    return {
      ArrowRight: () => move(1),
      ArrowLeft: () => move(-1),
      ArrowDown: () => move(lineLength),
      ArrowUp: () => move(-lineLength),
      Enter: () => chords.focus(),
      " ": player.toggle,
      f: () => fullScreen.click(),
      d: () => {
        openTab(DIAGRAMS);
        editor.redraw();
      },
      Delete: () => useBarTool("clear"),
      Backspace: () => useBarTool("clear"),
      "?": showKeyboardHelp,
    }[key];
  }

  function findCommand(key, isShifted) {
    if (key === "z") return () => editor.move(isShifted ? 1 : -1);
    if (key === "y") return () => editor.move(1);
    if (key === "x") return cut;
    return key in BAR_TOOLS ? () => useBarTool(BAR_TOOLS[key]) : null;
  }
  async function cut() {
    const { current, range } = editor.selection;
    await useBarTool("copy");
    Object.assign(editor.selection, { current, range });
    await useBarTool("clear");
  }

  function extend(step) {
    editor.isFollowing = false;
    extendSelection(editor.selection, step, editor.grid.m.length);
    editor.redraw();
  }

  function goToBar(step) {
    editor.goToBar(step);
    editor.scrollToSelection();
  }

  function typeChord(letter) {
    chords.focus();
    const separator = chords.value && !/\s$/.test(chords.value) ? " " : "";
    chords.value += separator + letter;
    chords.dispatchEvent(new Event("input", { bubbles: true }));
  }
}
