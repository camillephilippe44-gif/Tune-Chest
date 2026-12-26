/** Double note choisie : quelle note changer, et sa hauteur. */
import { namePitch } from "../../../../shared/abc/pitches.js";
import { getPitch, isChord, listHeads } from "../abc/notes.js";
import { render } from "../templates.js";

export function showDoubleNote({ editor, doubleNote }, note, selectedHead) {
  const heads = note && isChord(note) ? listHeads(note) : [];
  const button = editor.querySelector('[data-action="toggleDouble"]');
  button.classList.toggle("on", heads.length > 0);
  doubleNote.hidden = !heads.length;
  if (!heads.length) return;
  const { row, choices } = render("double-note").refs;
  choices.append(...listChoices(heads).map((choice) => createChoice(choice, selectedHead)));
  doubleNote.replaceChildren(row);
}

/** De haut en bas, comme sur la portée, puis toutes ensemble. */
function listChoices(heads) {
  const sorted = heads
    .map((head, index) => ({ index, pitch: getPitch(head), accidental: head.accidental }))
    .sort((a, b) => b.pitch - a.pitch);
  const choices = sorted.map(({ index, pitch, accidental }, place) => ({
    head: index,
    name: namePlace(place, sorted.length),
    pitch: namePitch(pitch, accidental),
  }));
  const all = heads.length > 2 ? "Toutes" : "Les deux";
  return [...choices, { head: null, name: all, pitch: "↕" }];
}
function namePlace(place, count) {
  if (place === 0) return "En haut";
  return place === count - 1 ? "En bas" : "Au milieu";
}

function createChoice({ head, name, pitch }, selectedHead) {
  const { choice, ...refs } = render("double-note-choice").refs;
  choice.dataset.value = head ?? "";
  choice.classList.toggle("on", head === selectedHead);
  choice.setAttribute("aria-pressed", head === selectedHead);
  refs.name.textContent = name;
  refs.pitch.textContent = pitch;
  return choice;
}
