/** Boutons d'accords, communs aux panneaux. */
import { SAME_CHORD, SILENCE, stripChordTiming } from "../../../../shared/chord-timing.js";
import { notify } from "../../../../bridges/common.js";
import { chooseChordPosition } from "../../../../bridges/diagrams.js";
import {
  ACCIDENTALS,
  getAccidental,
  toggleAccidental,
} from "../../../../shared/music/accidentals.js";
import { listChordQualities } from "../../../../shared/music/chord-qualities.js";
import { formatChord } from "../../../../shared/chord-notation.js";
import { createChordLabel, createRest } from "../../drawing/chord-label.js";
import { changeType, getType } from "../../model/chord-name.js";
import { previewChord } from "../../playback/preview.js";
import { render } from "../../templates.js";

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

/**
 * Ligne des types : ils changent le dernier accord écrit ; toucher le même type le retire. À droite,
 * `onColor` ouvre les couleurs, et ▦ la position de l'accord.
 */
export function createTypeButtons(editor, { onColor } = {}) {
  const { content, refs } = render("chord-types");
  const last = editor.getLastChord();
  const shown = last && editor.showChord(last);
  if (last) refs.chosen.append(createChordLabel(stripChordTiming(shown)));
  const mount = ({ label, title, isOn }, change) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.title = title;
    button.ariaLabel = title;
    button.classList.toggle("p", Boolean(last) && isOn);
    button.addEventListener("click", () =>
      changeLastChord(editor, "Touche d’abord un accord, puis son type.", change),
    );
    return button;
  };
  refs.buttons.append(
    ...ACCIDENTALS.map(({ accidental, label, title }) =>
      mount({ label, title, isOn: last && getAccidental(shown) === accidental }, (chord) =>
        editor.hearChord(toggleAccidental(editor.showChord(chord), accidental)),
      ),
    ),
    ...listChordQualities().map(({ type, label, title }) =>
      mount({ label, title, isOn: last && getType(last) === type }, (chord) =>
        getType(chord) === undefined
          ? chord
          : changeType(chord, getType(chord) === type ? "" : type),
      ),
    ),
  );
  if (onColor) refs.color.addEventListener("click", onColor);
  else refs.color.remove();
  refs.diagram.disabled = !last;
  refs.diagram.addEventListener("click", () =>
    chooseChordPosition(editor.grid, stripChordTiming(shown), editor.commit),
  );
  return content;
}

/** Le dernier accord écrit, même si l'on est passé à la mesure suivante. */
export function changeLastChord(editor, missingMessage, change) {
  const changed = editor.changeLastChord(change);
  if (changed) previewChord(changed);
  else notify(missingMessage);
}
