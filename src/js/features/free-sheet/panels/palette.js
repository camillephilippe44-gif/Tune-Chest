/** Accords à toucher : ceux de la feuille, ceux de la tonalité, ou les notes une par une. */
import { createRest, listUsualChords } from "../../../bridges/sheet.js";
import { createChordName } from "../../../bridges/songs.js";
import { createColorDots } from "../../../shared/chord-colors/chord-colors.js";
import { stripChordTiming } from "../../../shared/chord-timing.js";
import { changeChord, changeColor, eraseSelectedChord, writeChord } from "../bar-actions.js";
import { CONTINUES, listParts, SILENCE, toggleBass } from "../../../shared/music/bar-places.js";
import { listColorChords } from "../../../shared/music/key-chords.js";
import { createButton } from "../button.js";
import { listWrittenChords } from "../elements.js";
import { render } from "../templates.js";
import { NOTES } from "./keys.js";

const MAX_USED_CHORDS = 12;

export function createPalette(editor) {
  const { state } = editor;
  if (state.choice === "chord" || state.choice === "bass") return createNotes(editor);
  if (state.choice === "color") return createColors(editor);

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
  refs.bass.disabled = !editor.getChosenChord();
  refs.bass.addEventListener("click", () => openChoice(editor, "bass"));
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

function createColors(editor) {
  const { content, refs } = render("chord-colors");
  const { chord } = editor.getChosenChord() || {};
  refs.back.before(...createColorDots(chord, (change) => changeColor(editor, change)));
  refs.back.addEventListener("click", () => openChoice(editor, ""));
  return content;
}

/** Accords moins attendus : un par demi-ton, depuis la tonique. */
function createColorChords(editor) {
  const chords = listColorChords(editor.getKey());
  if (!chords.length) return [];
  const { content, refs } = render("color-chords");
  refs.chords.append(
    ...chords.map((chord) =>
      createButton(createChordName(editor.showChord(chord)), () => writeChord(editor, chord)),
    ),
  );
  return [content];
}

function createNotes(editor) {
  const isBass = editor.state.choice === "bass";
  // La basse va sous un accord déjà écrit, peut-être dans un autre bloc.
  const { elementId } = (isBass && editor.getChosenChord()) || editor.state.selection;
  const hear = (note) => editor.hearChordIn(elementId, note);
  const { content, refs } = render("notes");
  refs.title.textContent = isBass ? "Basse" : "Autre accord";
  refs.back.before(
    ...NOTES.map((shownNote) => createButton(shownNote, () => choose(hear(shownNote)))),
  );
  refs.back.addEventListener("click", () => openChoice(editor, ""));
  if (!isBass) content.append(...createColorChords(editor));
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
