/** Raccourcis du clavier : Échap, Ctrl+Z, flèches, et les accords par leur lettre. */
import { changeAccidental, changeChord, eraseSelectedChord, writeChord } from "./bar-actions.js";
import { addSeventh, toggleQuality } from "../../shared/music/bar-places.js";
import { clearSpan, copySpan, cutSpan, pasteOnSpan } from "./bar-span.js";
import { NO_INK } from "./editor.js";

const FIELDS = "input, textarea, select";
/** Fenêtres ouvertes par-dessus la feuille : le clavier est à elles. */
const EDITORS = ".chord-editor, .score-editor";

/** Rend la fonction qui arrête l'écoute. */
export function watchKeyboard(editor, { openInk, close }) {
  const { state } = editor;
  document.addEventListener("keydown", readKey, true);
  return () => document.removeEventListener("keydown", readKey, true);

  function readKey(event) {
    if (document.querySelector(EDITORS)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      goBack();
      return;
    }
    if (!state.isEditing || event.target.matches?.(FIELDS)) return;
    const isCommand = event.metaKey || event.ctrlKey;
    if (isCommand && event.key.toLowerCase() === "z") {
      event.preventDefault();
      editor.move(event.shiftKey ? 1 : -1);
      return;
    }
    if (state.span) {
      const use = findSpanAction(event.key, isCommand);
      if (use) event.preventDefault();
      use?.(editor);
      return;
    }
    if (isCommand || event.altKey || state.selection?.barIndex == null) return;
    const action = findAction(event.key);
    if (!action) return;
    event.preventDefault();
    action();
  }

  function findSpanAction(key, isCommand) {
    if (isCommand) return { c: copySpan, x: cutSpan, v: pasteOnSpan }[key.toLowerCase()];
    return { Backspace: clearSpan, Delete: clearSpan }[key];
  }

  /** Échap ferme d'abord le stylet, puis le panneau, puis la fenêtre. */
  function goBack() {
    if (state.span) editor.select(null);
    else if (state.inkMode) openInk(NO_INK);
    else if (state.selection) editor.select(null);
    else close();
  }

  function findAction(key) {
    if (/^[a-g]$/i.test(key)) return () => writeChord(editor, key.toUpperCase());
    return {
      ArrowRight: () => editor.goToBar(1),
      ArrowLeft: () => editor.goToBar(-1),
      Backspace: () => eraseSelectedChord(editor),
      Delete: () => eraseSelectedChord(editor),
      "#": () => changeAccidental(editor, "#"),
      m: () => changeChord(editor, (chord) => toggleQuality(chord, "m")),
      7: () => changeChord(editor, addSeventh),
    }[key];
  }
}
