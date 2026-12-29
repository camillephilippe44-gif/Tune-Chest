/** Boutons d'accords, communs aux panneaux. */
import { SAME_CHORD, SILENCE } from "../../../../shared/chord-timing.js";
import { notify } from "../../../../bridges/common.js";
import { ACCIDENTALS, toggleAccidental } from "../../../../shared/music/accidentals.js";
import { formatChord } from "../../../../shared/chord-notation.js";
import { createRest } from "../../drawing/chord-label.js";
import { changeType, getType } from "../../model/chord-name.js";
import { previewChord } from "../../playback/preview.js";
import { render } from "../../templates.js";
import { listQuickTypes } from "../chord-types.js";

/** `chords` : accords entendus ; ils s'affichent dans la position du capo. */
export function createChordButtons(chords, editor, { hasTitle = false } = {}) {
  return chords.map((chord) => {
    const button = document.createElement("button");
    button.textContent = formatChord(editor.showChord(chord));
    if (hasTitle) button.title = chord;
    button.addEventListener("click", () => {
      previewChord(chord);
      editor.addChord(chord);
    });
    return button;
  });
}

/** « % », silence, et effacer le dernier accord. */
export function mountSpecialChords({ same, silence, erase }, editor) {
  same.addEventListener("click", () => editor.addChord(SAME_CHORD));
  silence.addEventListener("click", () => editor.addChord(SILENCE));
  erase.addEventListener("click", () => editor.eraseLastChord());
}

export function createSpecialChords(editor) {
  const { content, refs } = render("special-chords");
  refs.silence.append(createRest());
  mountSpecialChords(refs, editor);
  return content;
}

/** Types d'accords : changent le dernier accord écrit ; toucher le même type le retire. */
export function createTypeButtons(editor) {
  const { content, refs } = render("chord-types");
  refs.buttons.append(
    ...ACCIDENTALS.map(({ accidental, label, title }) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.title = title;
      button.ariaLabel = title;
      button.addEventListener("click", () =>
        changeLastChord(editor, "Touche d’abord un accord, puis son type.", (chord) =>
          editor.hearChord(toggleAccidental(editor.showChord(chord), accidental)),
        ),
      );
      return button;
    }),
    ...listQuickTypes().map(({ type, label, title }) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.title = title;
      button.addEventListener("click", () =>
        changeLastChord(editor, "Touche d’abord un accord, puis son type.", (chord) =>
          getType(chord) === undefined
            ? chord
            : changeType(chord, getType(chord) === type ? "" : type),
        ),
      );
      return button;
    }),
  );
  return content;
}

/** Le dernier accord écrit, même si l'on est passé à la mesure suivante. */
export function changeLastChord(editor, missingMessage, change) {
  const changed = editor.changeLastChord(change);
  if (changed) previewChord(changed);
  else notify(missingMessage);
}
