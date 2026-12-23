/** Raccourcis du clavier de l'éditeur de grille. */
import { isTyping } from "../../../shared/keyboard.js";
import { showKeyboardHelp } from "../../../shared/legacy-grids.js";
import { DIAGRAMS, openTab } from "./preferences.js";

/** Fenêtres posées sur l'éditeur : elles ont leurs propres raccourcis. */
const WINDOWS_ABOVE = "#svmod, #cmmod, .chord-editor, .action-sheet-backdrop, .leave-dialog";
const UNDO_FIELDS = 'textarea, input:not([type="range"])';

/** `signal` arrête l'écoute quand la fenêtre se ferme. */
export function watchKeyboard({ chords, fullScreen }, editor, { signal, player }) {
  document.addEventListener("keydown", readKey, { signal });

  function readKey(event) {
    if (event.defaultPrevented || document.querySelector(WINDOWS_ABOVE)) return;
    const action = findAction(event);
    if (!action) return;
    event.preventDefault();
    action();
  }

  function findAction(event) {
    const { key, target } = event;
    if (event.metaKey || event.ctrlKey) {
      if (key.toLowerCase() !== "z" || target.matches?.(UNDO_FIELDS)) return null;
      return () => editor.move(event.shiftKey ? 1 : -1);
    }
    if (event.altKey || isTyping(event)) return null;
    if (/^[A-G]$/.test(key)) return () => typeChord(key);
    return {
      ArrowRight: () => goToBar(1),
      ArrowLeft: () => goToBar(-1),
      " ": player.toggle,
      f: () => fullScreen.click(),
      d: () => {
        openTab(DIAGRAMS);
        editor.redraw();
      },
      Delete: () => editor.setBar([]),
      Backspace: () => editor.setBar([]),
      "?": showKeyboardHelp,
    }[key];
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
