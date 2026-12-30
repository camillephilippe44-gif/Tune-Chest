/**
 * Grille « à la main » : chaque case est un champ où l'on écrit au stylet ; l'iPad (Griffonner) ou
 * Android transforme l'écriture en texte, où l'on reconnaît les accords.
 */
import { formatTypedChord } from "../../../shared/chord-timing.js";
import { hasLineSign } from "../../../shared/ink/cut-line.js";
import { holdStill } from "../../../shared/ink/still-page.js";
import { listKeyChords } from "../../../shared/music/key-chords.js";
import { readSymbols } from "../../../shared/music/chord-names.js";
import { formatBar } from "../model/bar-text.js";
import { readHandwriting } from "../model/handwriting.js";
import { selectBar } from "../model/selection.js";
import { render } from "../templates.js";

/** Attente après le dernier trait, avant de lire ce qui est écrit. */
const READING_DELAY = 500;
const TOUCH_EVENTS = ["click", "pointerdown", "mousedown", "touchstart", "pointerup", "touchend"];

export function mountHandwriting(container, editor) {
  const { grid, selection, tune } = editor;
  const keyChords = listKeyChords(tune.key).map(editor.showChord);
  const inputs = [...container.querySelectorAll(".grid-bar[data-bar]")].map(createInput);

  function createInput(bar) {
    const index = Number(bar.dataset.bar);
    const { content, refs } = render("bar-writing");
    const { input, reading } = refs;
    let timer = null;
    input.ariaLabel = `Accords de la mesure ${index + 1}`;
    input.value = formatBar(grid.m[index].map(editor.showChord));
    let lastText = input.value;
    /** Où le stylet s'est posé dans la mesure, de 0 à 1. */
    let touchedAt = 0.5;
    let isPen = false;

    const read = ({ isDone }) => {
      clearTimeout(timer);
      timer = null;
      // La grille a été redessinée : cette case n'écrit plus rien.
      if (!input.isConnected) return;
      if (hasLineSign(input.value, lastText)) {
        input.value = lastText;
        editor.cutBar(index, touchedAt);
        return;
      }
      const text = input.value.trim();
      lastText = input.value;
      const { chords, isUnclear } = readHandwriting(text, keyChords, readSymbols);
      if (!text) grid.m[index] = [];
      else if (chords.length) grid.m[index] = chords.map(editor.hearChord);
      editor.record({ isTyping: true });
      input.classList.toggle("is-unclear", isUnclear || (Boolean(text) && !chords.length));
      reading.textContent = chords.map(formatTypedChord).join(" · ");
      editor.showCurrentBar();
      if (!isDone || !chords.length || isUnclear) return;
      input.value = formatBar(chords);
      lastText = input.value;
    };
    input.addEventListener("pointerdown", ({ clientX, pointerType }) => {
      isPen = pointerType === "pen";
      const { left, width } = bar.getBoundingClientRect();
      touchedAt = (clientX - left) / width;
    });
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => read({ isDone: false }), READING_DELAY);
    });
    input.addEventListener("change", () => read({ isDone: true }));
    input.addEventListener("blur", () => {
      if (timer) read({ isDone: true });
    });
    input.addEventListener("focus", () => {
      if (isPen) holdStill(container.closest(".grid-editor-page"));
      editor.isFollowing = false;
      editor.forgetPlaces();
      selectBar(selection, index);
      editor.showCurrentBar();
    });
    // Écrire dans la case ne choisit pas la mesure et ne commence pas un glisser.
    for (const name of TOUCH_EVENTS) {
      input.addEventListener(name, (event) => event.stopPropagation(), { passive: true });
    }
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      const isNext = event.key === "Enter" || (event.key === "Tab" && !event.shiftKey);
      if (!isNext && event.key !== "Escape") return;
      event.preventDefault();
      if (isNext && inputs[index + 1]) inputs[index + 1].focus();
      else input.blur();
    });
    bar.append(content);
    return input;
  }
}
