/** Haut de l'éditeur : nom de l'accord, autres noms possibles, tonalité, type et basse. */
import { CHORD_TYPES, CHORD_TYPE_GROUPS } from "../../shared/legacy-chords.js";
import { playPosition } from "./listen.js";
import { addOptionGroup, createOption, render } from "./templates.js";

const NOTES = Array.from({ length: 12 }, (_, note) => note);

export function createNaming(view) {
  const { editor } = view;
  const { content, refs } = render("naming");
  refs.name.value = editor.name;
  refs.name.addEventListener("input", () => renameChord(refs.name, view));
  refs.listen.addEventListener("click", () => playPosition(editor.frets));
  fillOtherNames(refs.otherNames, view);
  fillFields(refs, view);
  return content;
}

/** Pendant la frappe, l'éditeur suit dès que le nom est reconnu, sans perdre le curseur. */
function renameChord(input, { editor, box, redraw }) {
  editor.setName(input.value.trim());
  if (!editor.chord) {
    box.querySelector('[data-ref="confirm"]').disabled = true;
    return;
  }
  const cursor = input.selectionStart;
  editor.showsAllPositions = false;
  redraw();
  const newInput = box.querySelector('[data-ref="name"]');
  newInput.focus();
  newInput.setSelectionRange(cursor, cursor);
}

function fillOtherNames(container, { editor, redraw }) {
  const names = editor.listOtherNames();
  if (!names.length) {
    container.remove();
    return;
  }
  for (const name of names) {
    const button = document.createElement("button");
    button.textContent = name;
    button.addEventListener("click", () => {
      editor.setName(name);
      redraw();
    });
    container.append(button);
  }
}

function fillFields(refs, { editor, redraw }) {
  const { chord, accidental } = editor;
  const createNote = (note, isSelected) =>
    createOption({ value: note, label: editor.nameNote(note), isSelected });
  refs.root.append(...NOTES.map((note) => createNote(note, note === chord?.root)));
  const slashBass = chord && chord.bass !== chord.root ? chord.bass : null;
  refs.bass.append(
    createOption({ value: "", label: "—", isSelected: slashBass === null }),
    ...NOTES.map((note) => createNote(note, note === slashBass)),
  );
  fillTypes(refs.type, chord);

  const compose = () => {
    const bass = refs.bass.value === "" ? null : Number(refs.bass.value);
    editor.compose(Number(refs.root.value), refs.type.value, bass);
    redraw();
  };
  for (const select of [refs.root, refs.type, refs.bass]) {
    select.addEventListener("change", compose);
  }
  for (const [button, value] of [
    [refs.flat, "b"],
    [refs.sharp, "#"],
  ]) {
    button.classList.toggle("on", accidental === value);
    button.addEventListener("click", () => {
      editor.setAccidental(value);
      redraw();
    });
  }
}

/** Un type rare, écrit à la main, est ajouté en tête de liste. */
function fillTypes(select, chord) {
  if (chord && !CHORD_TYPES.some(({ id }) => id === chord.type)) {
    select.append(createOption({ value: chord.type, label: chord.type || "?", isSelected: true }));
  }
  CHORD_TYPE_GROUPS.forEach((label, index) => {
    const types = CHORD_TYPES.filter(({ group }) => group === index);
    addOptionGroup(
      select,
      label,
      types.map(({ id, label: name }) => ({
        value: id,
        label: name,
        isSelected: chord?.type === id,
      })),
    );
  });
}
