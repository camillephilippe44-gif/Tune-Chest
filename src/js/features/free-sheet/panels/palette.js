/** Accords à toucher : ceux de la feuille, ceux de la tonalité, ou les notes une par une. */
import { stripChordTiming } from "../../../shared/legacy-chords.js";
import { createRest, listUsualChords } from "../../../shared/legacy-sheet.js";
import { createChordName } from "../../../shared/legacy-songs.js";
import { changeChord, eraseSelectedChord, writeChord } from "../bar-actions.js";
import { CONTINUES, listParts, SILENCE, toggleBass } from "../bars.js";
import { createButton } from "../button.js";
import { listWrittenChords } from "../elements.js";
import { render } from "../templates.js";
import { NOTES } from "./keys.js";

const MAX_USED_CHORDS = 12;

export function createPalette(editor) {
  const { state } = editor;
  if (state.choice === "chord" || state.choice === "bass") return createNotes(editor);

  const { content, refs } = render("palette");
  const createChord = (chord) =>
    createButton(createChordName(editor.showChord(chord)), () => writeChord(editor, chord));
  const usualChords = listUsualChords(editor.getKey());
  const usedChords = listUsedChords(editor).filter((chord) => !usualChords.includes(chord));
  if (usedChords.length) refs.used.append(...usedChords.slice(-MAX_USED_CHORDS).map(createChord));
  else refs.used.remove();
  refs.usual.append(...usualChords.map(createChord));

  refs.other.addEventListener("click", () => openChoice(editor, "chord"));
  if (listParts(editor.getBar()).length > 1) refs.repeat.remove();
  refs.repeat.addEventListener("click", () => writeChord(editor, CONTINUES));
  refs.silence.append(createRest());
  refs.silence.addEventListener("click", () => writeChord(editor, SILENCE));
  refs.erase.addEventListener("click", () => eraseSelectedChord(editor));
  return content;
}

function listUsedChords(editor) {
  const names = listWrittenChords(editor.getElements()).map(stripChordTiming);
  return [...new Set(names)].filter((name) => name !== SILENCE);
}

function openChoice(editor, choice) {
  editor.state.choice = choice;
  editor.redraw();
}

function createNotes(editor) {
  const isBass = editor.state.choice === "bass";
  const { content, refs } = render("notes");
  refs.title.textContent = isBass ? "Basse" : "Autre accord";
  refs.back.before(
    ...NOTES.map((shownNote) => createButton(shownNote, () => choose(editor.hearChord(shownNote)))),
  );
  refs.back.addEventListener("click", () => openChoice(editor, ""));
  return content;

  function choose(note) {
    if (!isBass) {
      writeChord(editor, note);
      return;
    }
    editor.state.choice = "";
    changeChord(editor, (chord) => toggleBass(chord, note));
  }
}
