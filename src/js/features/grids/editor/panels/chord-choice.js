/**
 * Choix ouvert à la place de la palette : autre accord, basse ou couleur (`editor.form`). Les mêmes
 * boutons, aux mêmes places, que dans une grille libre.
 */
import { notify } from "../../../../bridges/common.js";
import { createColorDots } from "../../../../shared/chord-colors/chord-colors.js";
import { stripChordTiming } from "../../../../shared/chord-timing.js";
import { listColorChords } from "../../../../shared/music/key-chords.js";
import { changeBass, splitName } from "../../model/chord-name.js";
import { previewChord } from "../../playback/preview.js";
import { render } from "../../templates.js";
import { NOTES } from "../chord-types.js";
import { changeLastChord, createChordButtons } from "./palette.js";

const OTHER = "otherChord";
const BASS = "bass";
export const COLOR = "color";

export function toggleForm(editor, form) {
  editor.form = editor.form === form ? null : form;
  editor.redraw();
}

/** « … » et « / basse », à la fin de la palette. */
export function createChoiceButtons(editor) {
  const { content, refs } = render("chord-choice-buttons");
  refs.other.addEventListener("click", () => toggleForm(editor, OTHER));
  refs.bass.disabled = !editor.getLastChord();
  refs.bass.addEventListener("click", () => toggleForm(editor, BASS));
  return content;
}

/** Rend le choix ouvert, ou `null`. */
export function createChordChoice(editor) {
  if (editor.form === COLOR) return createColors(editor);
  if (editor.form === BASS) return createNotes(editor, "Basse", writeBass);
  if (editor.form !== OTHER) return null;
  const content = createNotes(editor, "Autre accord", writeOther);
  const colors = listColorChords(editor.tune.key);
  if (!colors.length) return content;
  const { content: more, refs } = render("color-chords");
  refs.chords.append(...createChordButtons(colors, editor, { hasTitle: true }));
  content.append(more);
  return content;
}

function createNotes(editor, title, write) {
  const { content, refs } = render("note-choice");
  refs.title.textContent = title;
  refs.back.before(
    ...NOTES.map((note) => {
      const button = document.createElement("button");
      button.textContent = note;
      button.addEventListener("click", () => {
        editor.form = null;
        write(editor, editor.hearChord(note));
      });
      return button;
    }),
  );
  refs.back.addEventListener("click", () => toggleForm(editor, null));
  return content;
}

function createColors(editor) {
  const { content, refs } = render("color-choice");
  const change = (color) => {
    editor.form = null;
    if (!editor.changeLastChord(color)) notify("Touche d’abord un accord dans la mesure.");
  };
  refs.back.before(...createColorDots(editor.getLastChord(), change));
  refs.back.addEventListener("click", () => toggleForm(editor, null));
  return content;
}

function writeOther(editor, chord) {
  previewChord(chord);
  editor.addChord(chord);
}

/** La même basse une deuxième fois s'enlève. */
function writeBass(editor, bass) {
  changeLastChord(editor, "Touche d’abord un accord dans la mesure.", (chord) => {
    const name = splitName(stripChordTiming(chord));
    return name ? changeBass(chord, name.bass === bass ? "" : bass) : chord;
  });
}
