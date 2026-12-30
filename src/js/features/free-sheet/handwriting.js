/**
 * Écrire les accords au stylet dans les cases (reconnus par « Griffonner » de l'iPad). Une mesure
 * découpée a une case par partie ; une mesure entière n'en a qu'une, où l'on peut en écrire deux.
 * Le doigt choisit la case, comme d'habitude, et les accords du panneau restent disponibles.
 *
 * On écrit vite, d'une case à l'autre : chaque case est lue pour elle-même, et rien ne se redessine
 * tant que le stylet n'est pas au repos.
 */
import {
  areCellsSlanted,
  describeSplit,
  formatTypedChord,
  isCounterclockwise,
  listUsualChords,
  readHandwriting,
} from "../../bridges/sheet.js";
import { cutBarAt, hasLineSign } from "../../shared/ink/cut-line.js";
import { holdStill } from "../../shared/ink/still-page.js";
import { readChordTiming, setChordColor } from "../../shared/chord-timing.js";
import { setCssVariables } from "../../shared/dom.js";
import { last } from "../../shared/lists.js";
import {
  CONTINUES,
  fillBar,
  getBeatIndex,
  listParts,
  setChord,
} from "../../shared/music/bar-places.js";
import { moveOn } from "./bar-actions.js";
import { createBar } from "./bars-view.js";
import { render } from "./templates.js";

/** Attente après le dernier trait, avant de lire ce qui est écrit. */
const READING_DELAY = 600;
/** Le stylet est au repos : l'écran peut bouger. */
const RESTING_DELAY = 1100;
const INPUTS = ".free-handwriting";

/**
 * `refreshPanel` redessine le panneau du bas. Rend `finish(event)`, à appeler quand on touche
 * l'écran : ce qui vient d'être écrit est lu avant de toucher un bouton.
 */
export function mountHandwriting(root, editor, refreshPanel) {
  const { state } = editor;
  /** Cases écrites, pas encore lues. */
  const unread = new Set();
  /** Ce qui attend que le stylet soit au repos. */
  const waiting = new Set();
  let restTimer;
  const redrawCells = [...root.querySelectorAll(".is-bars [data-bar]")].map(mountCell);
  return function finish({ target, pointerType }) {
    if (waiting.size) waitForRest();
    if (pointerType === "touch" || !target.closest(INPUTS)) for (const read of unread) read();
  };

  /** `redraw` : à faire une fois le stylet au repos ; chaque nouveau trait repousse l'attente. */
  function whenResting(redraw) {
    waiting.add(redraw);
    waitForRest();
  }

  function waitForRest() {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      const redraws = [...waiting];
      waiting.clear();
      if (root.isConnected) for (const redraw of redraws) redraw();
    }, RESTING_DELAY);
  }

  function refresh() {
    showSelection();
    refreshPanel();
  }

  function showSelection() {
    for (const redraw of redrawCells) redraw();
  }

  /** Rend la fonction qui redessine le découpage et la place choisie, sans toucher aux cases. */
  function mountCell(cell) {
    const { element: elementId } = cell.closest(".free-item").dataset;
    const barIndex = Number(cell.dataset.bar);
    const getBar = () => editor.findElement(elementId)?.m?.[barIndex];
    mountInputs();
    return redraw;

    function redraw() {
      const { selection } = state;
      const isChosen = selection?.elementId === elementId && selection.barIndex === barIndex;
      const drawn = createBar(getBar(), barIndex, { part: isChosen ? selection.part || 0 : null });
      cell.classList.toggle("is-selected", isChosen);
      for (const child of [...cell.children]) if (!child.matches(INPUTS)) child.remove();
      cell.prepend(...drawn.childNodes);
    }

    function mountInputs() {
      if (!cell.isConnected) return;
      const areas = listAreas(getBar());
      for (const input of cell.querySelectorAll(INPUTS)) input.remove();
      const inputs = areas.map((area, part) => createInput(area, part, areas.length));
      cell.append(...inputs);
      for (const input of inputs) fitText(input);
    }

    function createInput([left, bottom, right, top], part, count) {
      const { input } = render("handwriting").refs;
      setCssVariables(input, {
        "--left": `${(left + 1) * 50}%`,
        "--top": `${(1 - top) * 50}%`,
        "--width": `${(right - left) * 50}%`,
        "--height": `${(top - bottom) * 50}%`,
      });
      const isWhole = count === 1;
      if (!isWhole) input.ariaLabel = `Accord ${part + 1} de la mesure`;
      let timer;
      let lastText;
      let isFinger = false;
      /** Où le stylet s'est posé dans la mesure, de 0 à 1. */
      let touchedAt = 0.5;
      show();

      input.addEventListener("pointerdown", ({ pointerType, clientX }) => {
        isFinger = pointerType === "touch";
        const { left: start, width } = cell.getBoundingClientRect();
        touchedAt = (clientX - start) / width;
      });
      // Au doigt, on choisit la case sans ouvrir le clavier.
      input.addEventListener("mousedown", (event) => {
        if (isFinger) event.preventDefault();
      });
      input.addEventListener("click", (event) => {
        if (!isFinger) event.stopPropagation();
      });
      input.addEventListener("focus", () => {
        if (!isFinger) holdStill(root.querySelector(".free-scroller"));
        choosePlace();
        if (isFinger) refresh();
        else whenResting(refresh);
      });
      input.addEventListener("input", () => {
        clearTimeout(timer);
        unread.add(readNow);
        timer = setTimeout(() => {
          if (input.isConnected && readNow()) whenResting(refresh);
        }, READING_DELAY);
      });
      // Sans redessiner le panneau : on est peut-être en train d'y toucher un bouton.
      input.addEventListener("change", () => {
        if (!readNow()) return;
        whenResting(() => {
          if (listParts(getBar()).length !== count) mountInputs();
          else if (input !== document.activeElement) show();
        });
      });
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        const inputs = [...root.querySelectorAll(INPUTS)];
        const next = inputs[inputs.indexOf(input) + 1];
        if (next) next.focus();
        else input.blur();
      });
      return input;

      function choosePlace() {
        const selection = { elementId, barIndex, part };
        Object.assign(state, { selection, lastPart: null, written: null, choice: "" });
      }

      function show() {
        const chord = setChordColor(findChord(getBar(), part), "");
        input.value = chord ? formatTypedChord(editor.showChordIn(elementId, chord)) : "";
        lastText = input.value;
        fitText(input);
      }

      /** Rend vrai si la mesure a pris ce qui est écrit. */
      function readNow() {
        clearTimeout(timer);
        unread.delete(readNow);
        if (input.value === lastText) return true;
        const bar = getBar();
        if (bar && hasLineSign(input.value, lastText)) {
          input.value = lastText;
          cut(bar);
          return true;
        }
        const chords = bar && readChords(input, isWhole);
        if (!chords) return false;
        lastText = input.value;
        write(bar, chords);
        return true;
      }

      /** L'appareil a lu un trait : il découpe la mesure. */
      function cut(bar) {
        choosePlace();
        const options = { isSlanted: areCellsSlanted(), isCounterclockwise: isCounterclockwise() };
        editor.setBar(cutBarAt(bar, touchedAt, options));
        editor.record();
        whenResting(mountInputs);
        whenResting(refresh);
      }

      /** Comme un accord touché dans le panneau : la place suivante est prête. */
      function write(bar, chords) {
        // La couleur ne s'écrit pas à la main : l'accord garde la sienne.
        const heard = chords.map((chord, index) => {
          if (chord === CONTINUES) return chord;
          const { color } = readChordTiming(findChord(bar, part + index));
          return setChordColor(editor.hearChordIn(elementId, chord), color);
        });
        choosePlace();
        const written = isWhole ? fillWhole(bar, heard) : setChord(bar, part, heard[0] || "");
        editor.setBar(written);
        if (heard.length) {
          moveOn(editor, isWhole ? last(listParts(written)).index : getBeatIndex(written, part));
        }
        editor.record();
        whenResting(refresh);
      }
    }

    /** Accords écrits, tels qu'on les joue ; `null` si on n'arrive pas à les lire. */
    function readChords(input, isWhole) {
      const text = input.value.trim();
      const usualChords = listUsualChords(editor.getKey()).map((chord) =>
        editor.showChordIn(elementId, chord),
      );
      const { chords, isUnclear } = readHandwriting(text, usualChords);
      const isOne = chords.length === 1 && chords[0] !== CONTINUES;
      const isRead = !text || (isWhole ? chords.length > 0 : isOne);
      input.classList.toggle("is-unclear", !isRead || (Boolean(text) && isUnclear));
      return isRead ? chords : null;
    }
  }
}

/** Dans une petite case, un nom long s'écrit plus petit. */
function fitText(input) {
  input.classList.remove("is-tight");
  input.classList.toggle("is-tight", input.scrollWidth > input.clientWidth);
}

/** Accord écrit dans une partie, ou rien. */
const findChord = (bar, part) =>
  part < listParts(bar).length ? bar[getBeatIndex(bar, part)] || "" : "";
const fillWhole = (bar, chords) =>
  chords.length ? fillBar(bar, describeSplit(bar).shape, chords) : [];

/** Place de chaque partie : `[gauche, bas, droite, haut]`, de -1 à 1. */
function listAreas(bar) {
  const parts = listParts(bar);
  if (parts.length === 1) return [[-1, -1, 1, 1]];
  if (areCellsSlanted()) return describeSplit(bar).areas.slice(0, parts.length);
  const total = parts.reduce((sum, { length }) => sum + length, 0);
  const place = (beat) => (beat / total) * 2 - 1;
  return parts.map(({ index, length }) => [place(index), -1, place(index + length), 1]);
}
