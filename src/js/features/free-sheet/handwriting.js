/** Écrire les accords au stylet dans les cases (reconnus par « Griffonner » de l'iPad). */
import {
  describeSplit,
  formatTypedChord,
  listUsualChords,
  readHandwriting,
} from "../../bridges/sheet.js";
import { fillBar, listParts } from "../../shared/music/bar-places.js";
import { render } from "./templates.js";

/** Attente après le dernier trait, avant de lire ce qui est écrit. */
const READING_DELAY = 600;

export function mountHandwriting(root, editor) {
  const inputs = [...root.querySelectorAll(".is-bars [data-bar]")].map(createInput);

  function createInput(cell) {
    const { input } = render("handwriting").refs;
    const elementId = cell.closest(".free-item").dataset.element;
    const barIndex = Number(cell.dataset.bar);
    const getBar = () => editor.findElement(elementId)?.m?.[barIndex];
    let timer;
    input.value = listParts(getBar())
      .filter(({ chord }) => chord)
      .map(({ chord }) => formatTypedChord(editor.showChordIn(elementId, chord)))
      .join(" ");
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(read, READING_DELAY);
    });
    input.addEventListener("change", () => {
      clearTimeout(timer);
      read();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const next = inputs[inputs.indexOf(input) + 1];
      if (next) next.focus();
      else input.blur();
    });
    cell.append(input);
    return input;

    function read() {
      const text = input.value.trim();
      const usualChords = listUsualChords(editor.getKey()).map((chord) =>
        editor.showChordIn(elementId, chord),
      );
      const { chords, isUnclear } = readHandwriting(text, usualChords);
      const hasChords = chords.length > 0;
      input.classList.toggle("is-unclear", Boolean(text) && (isUnclear || !hasChords));
      const bar = getBar();
      if (!bar || (text && !hasChords)) return;
      const { shape } = describeSplit(bar);
      const heard = chords.map((chord) =>
        chord === "%" ? chord : editor.hearChordIn(elementId, chord),
      );
      editor.findElement(elementId).m[barIndex] = text ? fillBar(bar, shape, heard) : [];
      editor.record();
    }
  }
}
