/** Choix de l'accord d'un mot : accords déjà utilisés, accords courants, ou un autre à écrire. */
import { translate } from "../../../bridges/common.js";
import { CHORD_IN_TEXT, isChord } from "../song-text.js";
import { render } from "../templates.js";
import { getShift, transposeWord } from "../transposition.js";
import { findWord, moveChord } from "./word-chords.js";

const COMMON_CHORDS = ["G", "C", "D", "Em", "Am", "F", "A", "E", "Bm", "Dm"];
const MIN_CHOICES = 12;
const MAX_CHOICES = 18;
const ROOM_AFTER_USED = 4;
const MARGIN_ABOVE = 60;
const MIN_GAP = 20;

export function closeChordPicker(dialog) {
  dialog.querySelector(".chord-picker")?.remove();
}

/** `editor` : `{ dialog, doc, area, refresh }`. `target` : voir `findWord`. */
export function openChordPicker(editor, target) {
  const { dialog, doc, area } = editor;
  closeChordPicker(dialog);
  const shift = getShift(doc.song);
  const { refs } = render("chord-picker");
  const show = (chord) => transposeWord(chord, -shift.semitones, shift.spelling);
  const current = show(target.chord);

  const capo = shift.semitones ? ` · capo ${shift.semitones}` : "";
  refs.title.textContent = `${translate("Accord sur")} « ${target.word || "…"} »${capo}`;
  refs.choices.append(
    ...listChoices(doc.text, show).map((chord) => {
      const button = document.createElement("button");
      button.textContent = chord;
      button.classList.toggle("p", chord === current);
      button.addEventListener("click", () => choose(chord));
      return button;
    }),
  );
  refs.other.value = current;
  refs.other.placeholder = translate("Autre accord : D7, F#m, C/G…");
  refs.other.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    choose(refs.other.value);
  });
  refs.confirm.addEventListener("click", () => {
    if (refs.other.value.trim() || target.chord) choose(refs.other.value);
    else refs.other.focus();
  });
  refs.close.ariaLabel = translate("Fermer");
  refs.close.addEventListener("click", () => refs.picker.remove());
  if (target.chord) {
    refs.remove.textContent = translate("Retirer");
    refs.remove.addEventListener("click", () => choose(""));
    bindMove(refs.left, "Décaler l’accord d’une lettre vers la gauche", -1);
    bindMove(refs.right, "Décaler l’accord d’une lettre vers la droite", 1);
  } else for (const button of [refs.remove, refs.left, refs.right]) button.remove();
  dialog.append(refs.picker);
  requestAnimationFrame(() => keepWordVisible(editor, refs.picker, target.wordStart));

  function choose(text) {
    const chord = text.replace(/[[\]\s]/g, "").replace(/^[a-g]/, (letter) => letter.toUpperCase());
    refs.picker.remove();
    if (chord === current) return;
    const real = transposeWord(chord, shift.semitones, shift.spelling);
    area.replace(target.start, target.wordStart, chord ? `[${real}]` : "");
  }

  function bindMove(button, label, step) {
    button.title = translate(label);
    button.ariaLabel = translate(label);
    button.addEventListener("click", () => move(editor, target, step));
  }
}

function listChoices(text, show) {
  const used = [...text.matchAll(CHORD_IN_TEXT)]
    .map(([, chord]) => show(chord))
    .filter((chord) => isChord(chord) && /^[A-G]/.test(chord));
  const count = new Set(used).size + ROOM_AFTER_USED;
  const limit = Math.max(MIN_CHOICES, Math.min(MAX_CHOICES, count));
  return [...new Set([...used, ...COMMON_CHORDS])].slice(0, limit);
}

/** ◀ ▶ : jusqu'après la fin du mot, ou au-delà. */
function move(editor, target, step) {
  const { doc, area } = editor;
  const moved = moveChord(doc.model, target, step);
  if (!moved) return;
  doc.remember();
  doc.setModel(moved.model, moved.wordStart);
  area.draw();
  editor.refresh();
  const next = findWord(doc.text, moved.wordStart);
  const isBeforeWord = next && next.wordStart >= moved.wordStart;
  openChordPicker(editor, {
    ...target,
    start: moved.start,
    wordStart: moved.wordStart,
    word: isBeforeWord ? next.word : target.word,
  });
}

function keepWordVisible({ dialog, area }, picker, position) {
  if (!picker.isConnected) return;
  const range = document.createRange();
  range.setStart(...area.findPlace(position));
  const { bottom } = range.getBoundingClientRect();
  const { top } = picker.getBoundingClientRect();
  if (bottom > top - MIN_GAP) dialog.scrollTop += bottom - top + MARGIN_ABOVE;
}
