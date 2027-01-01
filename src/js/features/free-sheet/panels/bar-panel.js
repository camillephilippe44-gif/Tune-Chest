/** Panneau de la mesure choisie : découpage, accords proposés, type d'accord, basse. */
import { ACCIDENTALS, getAccidental } from "../../../shared/music/accidentals.js";
import {
  areCellsSlanted,
  describeDiagonals,
  createSplitIcon,
  describeSplit,
  formatTypedChord,
  getCopiedBars,
  toggleSlantedCells,
} from "../../../bridges/sheet.js";
import { createChordName } from "../../../bridges/songs.js";
import { listChordQualities } from "../../../shared/music/chord-qualities.js";
import { stripChordTiming } from "../../../shared/chord-timing.js";
import * as barActions from "../bar-actions.js";
import * as barTools from "../bar-tools.js";
import { readChord, SPLITS, toggleQuality } from "../../../shared/music/bar-places.js";
import { createButton } from "../button.js";
import { addChordDiagram } from "../element-actions.js";
import { listBars } from "../elements.js";
import { render } from "../templates.js";
import { fillKeys } from "./keys.js";
import { createPalette } from "./palette.js";
import { createTimingPanel } from "./timing-panel.js";

/** Boutons de « Copier, coller », dans le même ordre que dans l'éditeur d'un morceau. */
const TOOLS = { ...barActions, ...barTools };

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

function mountBarTools(editor, { tools, barTools: place }) {
  const { state } = editor;
  const { elementId, barIndex } = state.selection;
  const position = listBars(editor.getElements()).findIndex(
    (bar) => bar.elementId === elementId && bar.barIndex === barIndex,
  );
  tools.classList.toggle("p", state.areBarToolsOpen);
  tools.addEventListener("click", () => {
    state.areBarToolsOpen = !state.areBarToolsOpen;
    editor.redraw();
  });
  if (!state.areBarToolsOpen) {
    place.remove();
    return;
  }
  const { content, refs } = render("bar-tools");
  refs.label.textContent = `Mes. ${position + 1}`;
  const copyCount = getCopiedBars().length;
  refs.paste.disabled = !copyCount;
  refs.paste.classList.toggle("p", copyCount > 0);
  if (copyCount) refs.paste.append(` (${copyCount})`);
  for (const button of content.querySelectorAll("[data-action]")) {
    button.addEventListener("click", () => TOOLS[button.dataset.action](editor));
  }
  place.replaceWith(content);
}

function mountSplits(editor, container) {
  const { icon, title } = describeDiagonals();
  const { shape: currentShape } = describeSplit(editor.getBar());
  container.append(
    ...SPLITS.map(({ shape, beats }) =>
      createButton(createSplitIcon(shape), () => barActions.applySplit(editor, beats), {
        label: `Découper la mesure : ${shape.replace(/,/g, " + ")}`,
        isOn: shape === currentShape,
      }),
    ),
    createButton(
      icon,
      () => {
        toggleSlantedCells();
        editor.redraw();
      },
      { label: title, isOn: areCellsSlanted() },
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
  const shownChord = target && editor.showChordIn(target.elementId, target.chord);
  refs.qualities.append(
    ...ACCIDENTALS.map(({ accidental, label, title }) =>
      createButton(label, () => barActions.changeAccidental(editor, accidental), {
        label: title,
        isOn: target && getAccidental(shownChord) === accidental,
        isDisabled: !target,
      }),
    ),
    ...listChordQualities().map(({ type, label, title }) =>
      createButton(
        label,
        () => barActions.changeChord(editor, (current) => toggleQuality(current, type)),
        { label: title, isOn: chord?.quality === type, isDisabled: !target },
      ),
    ),
  );
}
