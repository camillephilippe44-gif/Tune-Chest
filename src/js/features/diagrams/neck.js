/** Manche de l'éditeur : poser les doigts, déplacer la position, choisir les doigtés. */
import { setCssVariables } from "../../shared/dom.js";
import { LAST_FRET } from "./chord-shape.js";
import {
  forgetFingering,
  getFingerLabel,
  getFingering,
  hasChosenFingering,
} from "./finger-store.js";
import { openFingerPicker } from "./finger-picker.js";
import { playPosition } from "./listen.js";
import { wasLongPressed, watchLongPress } from "./long-press.js";
import { setMakesBarre, settings } from "./settings.js";
import { createOption } from "./templates.js";

const VISIBLE_FRETS = 5;
const PRESS_DELAY = 450;

export function fillNeck(refs, view) {
  const { editor, redraw } = view;
  const { frets, firstFret } = editor;
  setCssVariables(refs.neck, {
    "--strings": frets.length,
    "--string-width": frets.length === 4 ? "56px" : "42px",
  });
  refs.openStrings.append(...frets.map((_, string) => createOpenString(string, view)));
  refs.firstFret.textContent = firstFret > 1 ? firstFret : "";
  refs.cells.classList.toggle("has-nut", firstFret === 1);
  refs.cells.append(...createCells(view));
  refs.notes.append(...editor.noteNames.map(createLabel));
  refs.degrees.append(...editor.degrees.map(createLabel));
  fillMoveButtons(refs, view);
  fillOpenMode(refs, view);

  const act = (action) => () => {
    action();
    redraw();
  };
  refs.clear.addEventListener(
    "click",
    act(() => editor.clear()),
  );
  if (hasChosenFingering(frets)) {
    refs.resetFingers.addEventListener(
      "click",
      act(() => forgetFingering(frets)),
    );
  } else {
    refs.resetFingers.remove();
  }
}

function createLabel(text) {
  const label = document.createElement("span");
  label.textContent = text;
  return label;
}

/** Au-dessus du manche : ○ corde à vide, × corde étouffée. */
function createOpenString(string, { editor, redraw }) {
  const fret = editor.frets[string];
  const button = document.createElement("button");
  if (fret <= 0) button.textContent = fret < 0 ? "×" : "○";
  button.addEventListener("click", () => {
    editor.setFret(string, fret === 0 ? -1 : 0);
    redraw();
  });
  return button;
}

function createCells(view) {
  const { frets, firstFret } = view.editor;
  const { fingers } = getFingering(frets);
  return Array.from({ length: VISIBLE_FRETS }, (_, row) => firstFret + row).flatMap((fret) =>
    frets.map((_, string) => createCell(string, fret, fingers[string], view)),
  );
}

function createCell(string, fret, finger, view) {
  const { editor, redraw } = view;
  const isPressed = editor.frets[string] === fret;
  const cell = document.createElement("button");
  cell.className = "chord-cell";
  cell.dataset.dc = `${string}:${fret}`;
  cell.setAttribute("aria-label", `Corde ${editor.frets.length - string}, case ${fret}`);
  cell.addEventListener("click", () => {
    if (wasLongPressed(cell)) return;
    editor.setFret(string, isPressed ? 0 : fret);
    redraw();
  });
  if (isPressed) {
    cell.classList.add("on");
    cell.title = "Appui long : changer de doigt";
    if (finger) cell.append(createLabel(getFingerLabel(finger)));
    watchLongPress(cell, { selector: ".chord-cell", delay: PRESS_DELAY }, () =>
      openFingerPicker(cell, string, view),
    );
  }
  return cell;
}

function fillMoveButtons(refs, { editor, redraw }) {
  for (const [button, shift] of [
    [refs.up, -1],
    [refs.down, 1],
  ]) {
    button.disabled = !editor.canMove(shift);
    button.addEventListener("click", () => {
      editor.move(shift);
      redraw();
    });
  }
  const { startFret, firstFret, frets } = editor;
  const lowest = settings.makesBarre && frets.includes(0) ? 0 : 1;
  const highest = Math.min(lowest + LAST_FRET - 1, startFret === null ? LAST_FRET - 4 : LAST_FRET);
  for (let fret = lowest; fret <= highest; fret++) {
    const isSelected = fret === (startFret ?? firstFret);
    refs.startFret.append(createOption({ value: fret, label: fret, isSelected }));
  }
  refs.startFret.addEventListener("change", () => {
    editor.moveTo(Number(refs.startFret.value));
    redraw();
  });
  if (editor.isLocked) refs.listen.addEventListener("click", () => playPosition(editor.frets));
  else refs.listen.remove();
}

/** Que deviennent les cordes à vide quand on déplace la position ? */
function fillOpenMode(refs, { editor, redraw }) {
  const { frets } = editor;
  const { makesBarre } = settings;
  const matters = frets.includes(0) || (makesBarre && frets.some((fret) => fret > 0));
  if (!matters) {
    refs.openMode.remove();
    return;
  }
  for (const [button, value] of [
    [refs.makeBarre, true],
    [refs.keepOpen, false],
  ]) {
    button.classList.toggle("on", makesBarre === value);
    button.addEventListener("click", () => {
      setMakesBarre(value);
      redraw();
    });
  }
}
