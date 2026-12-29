/** Panneau de la mesure choisie : découpage, accords proposés, type d'accord, basse. */
import { ACCIDENTALS, getAccidental } from "../../../shared/music/accidentals.js";
import {
  createSplitIcon,
  describeSplit,
  formatTypedChord,
  getCopiedBars,
} from "../../../bridges/sheet.js";
import { createChordName } from "../../../bridges/songs.js";
import { formatChord } from "../../../shared/chord-notation.js";
import { stripChordTiming } from "../../../shared/chord-timing.js";
import * as barActions from "../bar-actions.js";
import { readChord, SPLITS, toggleQuality } from "../../../shared/music/bar-places.js";
import { createButton } from "../button.js";
import { addChordDiagram } from "../element-actions.js";
import { listBars } from "../elements.js";
import { render } from "../templates.js";
import { fillKeys } from "./keys.js";
import { createPalette } from "./palette.js";
import { createTimingPanel } from "./timing-panel.js";

const QUALITIES = "m 7 m7 maj7 sus4 sus2 6 m6 9 add9 dim m7b5 aug 5".split(" ");

export function createBarPanel(editor) {
  const { content, refs } = render("bar-panel");
  const { state } = editor;
  const target = editor.getChosenChord();

  fillKeys(refs.key, editor);
  refs.close.addEventListener("click", () => editor.select(null));
  refs.insertBar.addEventListener("click", () => barActions.insertBar(editor));
  refs.removeBar.addEventListener("click", () => barActions.removeBar(editor));
  for (const button of content.querySelectorAll("[data-step]")) {
    button.addEventListener("click", () => editor.goToBar(Number(button.dataset.step)));
  }
  mountTyping(editor, refs);
  mountBarTools(editor, refs);
  mountSplits(editor, refs.splits);
  const isTimingShown = state.isTimingOpen && !state.choice;
  refs.choices.append(isTimingShown ? createTimingPanel(editor) : createPalette(editor));
  mountChordChanges(editor, refs, target);
  return refs.panel;
}

function mountTyping(editor, { chords: input }) {
  input.value = editor
    .getBar()
    .filter(Boolean)
    .map((chord) => formatTypedChord(editor.showChord(chord)))
    .join(" ");
  // Entrée passe à la mesure suivante : l'ancienne case ne doit plus rien écrire en disparaissant.
  let isDone = false;
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    isDone = true;
    barActions.typeChords(editor, input.value);
    editor.record();
    editor.state.mustFocusChords = true;
    editor.goToBar(1);
  });
  input.addEventListener("change", () => {
    if (isDone) return;
    barActions.typeChords(editor, input.value);
    editor.update();
  });
}

function mountBarTools(editor, { tools, barTools }) {
  const { state } = editor;
  const { elementId, barIndex } = state.selection;
  const position = listBars(editor.getElements()).findIndex(
    (bar) => bar.elementId === elementId && bar.barIndex === barIndex,
  );
  tools.textContent = `Mes. ${position + 1} ▾`;
  tools.classList.toggle("p", state.areBarToolsOpen);
  tools.addEventListener("click", () => {
    state.areBarToolsOpen = !state.areBarToolsOpen;
    editor.redraw();
  });
  if (!state.areBarToolsOpen) {
    barTools.remove();
    return;
  }
  const { content, refs } = render("bar-tools");
  const copyCount = getCopiedBars().length;
  refs.paste.disabled = !copyCount;
  refs.paste.classList.toggle("p", copyCount > 0);
  if (copyCount) refs.paste.append(` (${copyCount})`);
  for (const button of content.querySelectorAll("[data-action]")) {
    button.addEventListener("click", () => barActions[button.dataset.action](editor));
  }
  barTools.replaceWith(content);
}

function mountSplits(editor, container) {
  const { shape: currentShape } = describeSplit(editor.getBar());
  container.append(
    ...SPLITS.map(({ shape, beats }) =>
      createButton(createSplitIcon(shape), () => barActions.applySplit(editor, beats), {
        label: `Découper la mesure : ${shape.replace(/,/g, " + ")}`,
        isOn: shape === currentShape,
      }),
    ),
  );
}

function mountChordChanges(editor, refs, target) {
  const { state } = editor;
  const chord = target && readChord(target.chord);
  refs.chosenChord.append(
    target ? createChordName(editor.showChordIn(target.elementId, target.chord)) : "–",
  );
  refs.timing.classList.toggle("p", state.isTimingOpen);
  refs.timing.ariaPressed = String(state.isTimingOpen);
  refs.timing.addEventListener("click", () => {
    barActions.returnToWritten(editor);
    Object.assign(state, { isTimingOpen: !state.isTimingOpen, choice: "" });
    editor.redraw();
  });
  refs.diagram.disabled = !target;
  refs.diagram.addEventListener("click", () =>
    addChordDiagram(editor, editor.showChordIn(target.elementId, stripChordTiming(target.chord))),
  );
  refs.color.disabled = !target;
  refs.color.classList.toggle("p", state.choice === "color");
  refs.color.addEventListener("click", () => {
    state.choice = state.choice === "color" ? "" : "color";
    editor.redraw();
  });
  refs.bass.disabled = !target;
  refs.bass.classList.toggle("p", Boolean(chord?.bass));
  refs.bass.addEventListener("click", () => {
    state.choice = "bass";
    editor.redraw();
  });
  const shownChord = target && editor.showChordIn(target.elementId, target.chord);
  refs.qualities.append(
    ...ACCIDENTALS.map(({ accidental, label, title }) =>
      createButton(label, () => barActions.changeAccidental(editor, accidental), {
        label: title,
        isOn: target && getAccidental(shownChord) === accidental,
        isDisabled: !target,
      }),
    ),
    ...QUALITIES.map((quality) =>
      createButton(
        formatChord(`C${quality}`).slice(1),
        () => barActions.changeChord(editor, (current) => toggleQuality(current, quality)),
        { isOn: chord?.quality === quality, isDisabled: !target },
      ),
    ),
  );
}
