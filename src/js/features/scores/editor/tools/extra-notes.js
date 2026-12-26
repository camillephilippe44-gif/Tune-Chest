/** Réglage des notes ajoutées à la note choisie : double note, variations en rouge. */
import { INSERTION, REPLACEMENT } from "../../../../shared/abc/variations.js";
import { namePitch } from "../../../../shared/abc/pitches.js";
import { getPitch } from "../abc/notes.js";
import { DOUBLE, listExtraNotes } from "../operations/extra-notes.js";
import { render } from "../templates.js";

const NAMES = {
  [DOUBLE]: "Double note",
  [REPLACEMENT]: "Variation",
  [INSERTION]: "Rythme",
};

export function showExtraNotes({ editor, extraNotes }, note) {
  const extras = listExtraNotes(note);
  const kinds = extras.map(({ kind }) => kind);
  for (const button of editor.querySelectorAll('.extra-choice [data-action="toggleExtraNote"]')) {
    button.classList.toggle("on", kinds.includes(button.dataset.value));
  }
  extraNotes.replaceChildren(...extras.map(createRow));
}

function createRow({ kind, ...extra }) {
  const { row, name, pitch, up, down, accidental, remove } = render("extra-note").refs;
  row.classList.toggle("is-variation", kind !== DOUBLE);
  name.textContent = NAMES[kind];
  pitch.textContent = namePitch(getPitch(extra), extra.accidental);
  up.dataset.value = `${kind}:1`;
  down.dataset.value = `${kind}:-1`;
  accidental.dataset.value = kind;
  remove.dataset.value = kind;
  return row;
}
